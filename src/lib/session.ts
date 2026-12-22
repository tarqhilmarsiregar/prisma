import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE_NAME = "time_showcase_session";
export const CAMPUS_TOKEN_COOKIE_NAME = "time_campus_token";

export type AppRole = "MAHASISWA" | "DOSEN" | "ADMIN_LPM";
export type AppAuthSource = "CAMPUS_API" | "LOCAL";

export interface SessionPayload {
  userId: string;
  identifier: string;
  name: string;
  role: AppRole;
  authSource: AppAuthSource;
}

function getSessionSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be configured with at least 16 characters in production.");
    }
    return new TextEncoder().encode("dev-fallback-session-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    identifier: payload.identifier,
    name: payload.name,
    role: payload.role,
    authSource: payload.authSource,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.identifier !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "MAHASISWA" && payload.role !== "DOSEN" && payload.role !== "ADMIN_LPM") ||
      (payload.authSource !== "CAMPUS_API" && payload.authSource !== "LOCAL")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      identifier: payload.identifier,
      name: payload.name,
      role: payload.role,
      authSource: payload.authSource,
    };
  } catch {
    return null;
  }
}

export function getDashboardPathForRole(role: AppRole): string {
  switch (role) {
    case "ADMIN_LPM":
      return "/dashboard/admin";
    case "DOSEN":
      return "/dashboard/dosen";
    case "MAHASISWA":
    default:
      return "/dashboard/mahasiswa";
  }
}
