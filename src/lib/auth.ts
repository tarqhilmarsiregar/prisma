import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AuthSource, Prisma, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createRemoteJWKSet, decodeJwt, jwtVerify, type JWTPayload } from "jose";
import { prisma } from "@/lib/prisma";
import {
  CAMPUS_TOKEN_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/session";

export interface CampusAuthUser {
  identifier: string;
  name: string;
  email: string | null;
  prodiKode?: string | null;
  legacyUserIdIdentifier?: string | null;
  groups: string[];
  role: Role;
}

export interface CampusAuthResult {
  user: CampusAuthUser;
  rawToken: string;
}

function normalizeGroups(groups: unknown): string[] {
  if (!Array.isArray(groups)) {
    return [];
  }
  return groups
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        const candidate = record.name ?? record.code ?? record.slug;
        if (typeof candidate === "string") return candidate.trim();
      }
      return "";
    })
    .filter((g) => g.length > 0);
}

/**
 * Maps campus SSO group claims to internal application roles with strict priority:
 * administrator / prodi / lpm -> ADMIN_LPM
 * dosen -> DOSEN
 * mahasiswa (or default fallback) -> MAHASISWA
 */
export function mapGroupsToRole(groups: unknown): Role {
  const normalized = normalizeGroups(groups).map((g) => g.toLowerCase());

  if (
    normalized.some(
      (g) => g === "administrator" || g === "prodi" || g === "lpm"
    )
  ) {
    return Role.ADMIN_LPM;
  }

  if (normalized.includes("dosen")) {
    return Role.DOSEN;
  }

  return Role.MAHASISWA;
}

async function verifyOrDecodeCampusJwt(
  token: string,
  apiUrl: string
): Promise<JWTPayload | null> {
  const jwksUrl = process.env.CAMPUS_AUTH_JWKS_URL?.trim();
  const jwtSecret = process.env.CAMPUS_AUTH_JWT_SECRET?.trim();

  try {
    if (jwksUrl) {
      const jwks = createRemoteJWKSet(new URL(jwksUrl));
      const { payload } = await jwtVerify(token, jwks);
      return payload;
    }

    if (jwtSecret) {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(jwtSecret)
      );
      return payload;
    }

    const parsedApiUrl = new URL(apiUrl);
    const isLocalLoopback =
      parsedApiUrl.hostname === "localhost" ||
      parsedApiUrl.hostname === "127.0.0.1";
    if (parsedApiUrl.protocol !== "https:" && !isLocalLoopback) {
      console.warn(
        "[auth] Refusing unverified JWT decode over plain HTTP without CAMPUS_AUTH_JWT_SECRET or CAMPUS_AUTH_JWKS_URL."
      );
      return null;
    }

    if (process.env.CAMPUS_STRICT_JWT_VERIFY === "true") {
      console.warn(
        "[auth] Refusing unverified JWT decode while CAMPUS_STRICT_JWT_VERIFY=true without CAMPUS_AUTH_JWT_SECRET or CAMPUS_AUTH_JWKS_URL."
      );
      return null;
    }

    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[auth] Campus JWT decoded without signature verification; configure CAMPUS_AUTH_JWKS_URL or CAMPUS_AUTH_JWT_SECRET."
      );
    }

    const payload = decodeJwt(token);
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      console.warn("[auth] Campus JWT is already expired.");
      return null;
    }
    return payload;
  } catch (err) {
    console.warn(
      "[auth] Campus JWT verification/decode failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return null;
  }
}

function extractTokenFromBody(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const nested =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : null;

  const candidates = [
    record.token,
    record.access_token,
    record.jwt,
    nested?.token,
    nested?.access_token,
    nested?.jwt,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

function pickStringClaim(payload: JWTPayload, keys: string[]): string | null {
  const record = payload as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === "number" && Number.isFinite(val)) {
      return String(val);
    }
  }
  return null;
}

const KNOWN_PRODI_NAMES: Record<string, string> = {
  TI: "Teknik Informatika",
  SI: "Sistem Informasi",
};

export async function resolveOrEnsureProdiId(
  rawKode: string | null | undefined
): Promise<string | null> {
  const kode = rawKode?.trim().toUpperCase();
  if (!kode) return null;

  const existing = await prisma.programStudi.findUnique({
    where: { kode },
    select: { id: true },
  });
  if (existing) return existing.id;

  const defaultNama = KNOWN_PRODI_NAMES[kode];
  if (!defaultNama) return null;

  const created = await prisma.programStudi.upsert({
    where: { kode },
    update: {},
    create: { kode, nama: defaultNama },
    select: { id: true },
  });
  return created.id;
}

interface CampusStudentProfile {
  idUser: string | null;
  kodeProgramStudi: string | null;
  email: string | null;
  namaMahasiswa: string | null;
}

export async function fetchCampusStudentProfile(
  nim: string,
  token?: string | null,
  authApiUrl?: string
): Promise<CampusStudentProfile | null> {
  const configuredBase = process.env.CAMPUS_MAHASISWA_API_URL?.trim();
  const baseSource =
    authApiUrl ||
    process.env.CAMPUS_AUTH_API_URL?.trim() ||
    process.env.CAMPUS_DOSEN_API_URL?.trim();
  let endpointBase = configuredBase;

  if (!endpointBase && baseSource) {
    try {
      endpointBase = `${new URL(baseSource).origin}/rest/api/mahasiswa/nim`;
    } catch {
      return null;
    }
  }

  const bearerToken = token?.trim() || process.env.CAMPUS_API_TOKEN?.trim();
  if (!endpointBase || !nim.trim() || !bearerToken) {
    return null;
  }

  try {
    const url = `${endpointBase.replace(/\/+$/, "")}/${encodeURIComponent(nim.trim())}`;
    let response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    const fallbackToken = process.env.CAMPUS_API_TOKEN?.trim();
    if (!response.ok && fallbackToken && fallbackToken !== bearerToken) {
      response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${fallbackToken}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
    }

    if (!response.ok) {
      return null;
    }

    const body: unknown = await response.json();
    if (!body || typeof body !== "object") return null;
    const raw = body as Record<string, unknown>;
    const record =
      raw.data && typeof raw.data === "object"
        ? (raw.data as Record<string, unknown>)
        : raw;

    const rawIdUser = record.idUser;
    const idUser =
      typeof rawIdUser === "number" || typeof rawIdUser === "string"
        ? String(rawIdUser).trim()
        : null;
    const kodeProgramStudi =
      typeof record.kodeProgramStudi === "string" && record.kodeProgramStudi.trim()
        ? record.kodeProgramStudi.trim()
        : null;
    const email =
      typeof record.email === "string" && record.email.trim()
        ? record.email.trim()
        : null;
    const namaMahasiswa =
      typeof record.namaMahasiswa === "string" && record.namaMahasiswa.trim()
        ? record.namaMahasiswa.trim()
        : null;

    return { idUser, kodeProgramStudi, email, namaMahasiswa };
  } catch {
    return null;
  }
}

export async function authenticateViaCampusApi(
  username: string,
  password: string
): Promise<CampusAuthResult | null> {
  const apiUrl = process.env.CAMPUS_AUTH_API_URL?.trim();
  if (!apiUrl) {
    return null;
  }

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn(`[auth] Campus API returned HTTP ${response.status}.`);
      return null;
    }

    const body: unknown = await response.json();
    const token = extractTokenFromBody(body);
    if (!token) {
      console.warn("[auth] Campus API HTTP 200 did not contain a JWT token field.");
      return null;
    }

    const payload = await verifyOrDecodeCampusJwt(token, apiUrl);
    if (!payload) {
      return null;
    }

    const record = payload as Record<string, unknown>;
    const rawGroups =
      record.groups ??
      record.group ??
      record.roles ??
      record.role ??
      record.user_groups ??
      record.authorities;
    const normalizedInput = Array.isArray(rawGroups)
      ? rawGroups
      : typeof rawGroups === "string"
        ? rawGroups.split(",")
        : [];
    const groups = normalizeGroups(normalizedInput);
    const role = mapGroupsToRole(groups);

    const claimIdentifier = pickStringClaim(payload, [
      "identifier",
      "nim",
      "nidn",
      "username",
    ]);
    const subClaim = pickStringClaim(payload, ["user_id", "sub"]);
    let identifier = claimIdentifier ?? username.trim();
    let name =
      pickStringClaim(payload, [
        "name",
        "fullName",
        "full_name",
        "nama",
        "namaMahasiswa",
        "display_name",
      ]) ?? identifier;
    let email = pickStringClaim(payload, ["email"]);
    let prodiKode = pickStringClaim(payload, ["kodeProgramStudi", "prodi"]);
    let legacyUserIdIdentifier =
      subClaim && subClaim !== identifier ? subClaim : null;

    if (role === Role.MAHASISWA) {
      const studentProfile = await fetchCampusStudentProfile(identifier, token, apiUrl);
      if (studentProfile) {
        if (studentProfile.namaMahasiswa) {
          name = studentProfile.namaMahasiswa;
        }
        if (studentProfile.email) {
          email = studentProfile.email;
        }
        if (studentProfile.kodeProgramStudi) {
          prodiKode = studentProfile.kodeProgramStudi;
        }
        if (studentProfile.idUser && studentProfile.idUser !== identifier) {
          legacyUserIdIdentifier = studentProfile.idUser;
        }
      }
    } else if (!claimIdentifier && subClaim) {
      identifier = subClaim;
      if (name === username.trim()) {
        name = identifier;
      }
    }

    return {
      user: {
        identifier,
        name,
        email,
        prodiKode,
        legacyUserIdIdentifier,
        groups,
        role,
      },
      rawToken: token,
    };
  } catch (err) {
    console.warn(
      "[auth] Campus API request failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return null;
  }
}

export async function upsertCampusUser(campusUser: CampusAuthUser) {
  let existing = await prisma.user.findUnique({
    where: { identifier: campusUser.identifier },
    select: { id: true, email: true, authSource: true, prodiId: true },
  });

  if (!existing && campusUser.legacyUserIdIdentifier && campusUser.role === Role.MAHASISWA) {
    const legacy = await prisma.user.findUnique({
      where: { identifier: campusUser.legacyUserIdIdentifier },
      select: { id: true, email: true, authSource: true, prodiId: true, role: true },
    });
    if (legacy && legacy.role === Role.MAHASISWA) {
      existing = {
        id: legacy.id,
        email: legacy.email,
        authSource: legacy.authSource,
        prodiId: legacy.prodiId,
      };
    }
  }

  // Link pre-synced portal lecturer stub (`dosen-<id>`) when the lecturer logs in for the first time
  if (!existing && campusUser.role === Role.DOSEN) {
    const cleanEmail = campusUser.email?.trim().toLowerCase() || null;
    if (cleanEmail) {
      const byEmail = await prisma.user.findFirst({
        where: {
          identifier: { startsWith: "dosen-" },
          email: cleanEmail,
        },
        select: { id: true, email: true, authSource: true, prodiId: true },
      });
      if (byEmail) existing = byEmail;
    }

    if (!existing) {
      const syncedLecturers = await prisma.user.findMany({
        where: {
          identifier: { startsWith: "dosen-" },
          role: Role.DOSEN,
        },
        select: { id: true, name: true, email: true, authSource: true, prodiId: true },
      });
      const targetName = campusUser.name.trim().toLowerCase();
      const matched = syncedLecturers.find(
        (d) => d.name.trim().toLowerCase() === targetName
      );
      if (matched) {
        existing = {
          id: matched.id,
          email: matched.email,
          authSource: matched.authSource,
          prodiId: matched.prodiId,
        };
      }
    }
  }

  const resolvedProdiId = await resolveOrEnsureProdiId(campusUser.prodiKode);

  let safeEmail: string | null | undefined = undefined;
  if (campusUser.email) {
    const normalizedEmail = campusUser.email.trim().toLowerCase();
    const emailOwner = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (!emailOwner || (existing && emailOwner.id === existing.id)) {
      safeEmail = normalizedEmail;
    }
  }

  const rawGroupsValue = campusUser.groups as Prisma.InputJsonValue;

  if (existing) {
    // Preserve LOCAL fallback credentials if an identifier collides with a seeded/LPM local account
    const preserveLocalFallback = existing.authSource === AuthSource.LOCAL;

    return prisma.user.update({
      where: { id: existing.id },
      data: {
        ...(!preserveLocalFallback ? { identifier: campusUser.identifier } : {}),
        name: campusUser.name,
        role: campusUser.role,
        rawGroups: rawGroupsValue,
        ...(resolvedProdiId ? { prodiId: resolvedProdiId } : {}),
        ...(!preserveLocalFallback
          ? { authSource: AuthSource.CAMPUS_API, passwordHash: null }
          : {}),
        ...(safeEmail !== undefined ? { email: safeEmail } : {}),
      },
    });
  }

  return prisma.user.create({
    data: {
      identifier: campusUser.identifier,
      name: campusUser.name,
      email: safeEmail ?? null,
      prodiId: resolvedProdiId ?? null,
      passwordHash: null,
      authSource: AuthSource.CAMPUS_API,
      role: campusUser.role,
      rawGroups: rawGroupsValue,
    },
  });
}

export async function authenticateLocalUser(identifier: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { identifier },
  });

  if (!user || user.authSource !== AuthSource.LOCAL || !user.passwordHash) {
    return null;
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return null;
  }

  return user;
}

export function isHttpsRequest(request?: Request): boolean {
  if (request) {
    const forwardedProto = request.headers.get("x-forwarded-proto");
    if (forwardedProto) {
      return forwardedProto.split(",")[0]?.trim() === "https";
    }
    if (request.url.startsWith("https://")) {
      return true;
    }
    return false;
  }
  return Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"));
}

export async function attachSessionCookie(
  response: NextResponse,
  payload: SessionPayload,
  request?: Request
): Promise<NextResponse> {
  const token = await signSessionToken(payload);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttpsRequest(request),
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export function attachCampusTokenCookie(
  response: NextResponse,
  rawToken: string,
  request?: Request
): NextResponse {
  response.cookies.set(CAMPUS_TOKEN_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttpsRequest(request),
    maxAge: 60 * 60 * 24,
  });
  return response;
}

export function clearSessionCookie(
  response: NextResponse,
  request?: Request
): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttpsRequest(request),
    maxAge: 0,
  });
  response.cookies.set(CAMPUS_TOKEN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttpsRequest(request),
    maxAge: 0,
  });
  return response;
}

export async function getCampusTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CAMPUS_TOKEN_COOKIE_NAME)?.value ?? null;
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSessionFromCookies();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      identifier: true,
      name: true,
      email: true,
      bio: true,
      linkedinUrl: true,
      githubUrl: true,
      role: true,
      authSource: true,
      prodiId: true,
      prodi: {
        select: {
          id: true,
          kode: true,
          nama: true,
        },
      },
    },
  });

  return user;
}
