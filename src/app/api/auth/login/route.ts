import { NextResponse } from "next/server";
import { z } from "zod";
import {
  attachCampusTokenCookie,
  attachSessionCookie,
  authenticateLocalUser,
  authenticateViaCampusApi,
  upsertCampusUser,
} from "@/lib/auth";
import { getDashboardPathForRole } from "@/lib/session";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "NIM / NIDN / Username wajib diisi."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function getRemainingBlockSeconds(clientKey: string): number {
  const entry = failedLoginAttempts.get(clientKey);
  if (!entry) return 0;
  const now = Date.now();
  if (now >= entry.resetAt) {
    failedLoginAttempts.delete(clientKey);
    return 0;
  }
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    return Math.ceil((entry.resetAt - now) / 1000);
  }
  return 0;
}

function recordFailedAttempt(clientKey: string) {
  const now = Date.now();
  if (failedLoginAttempts.size > 1000) {
    for (const [key, val] of failedLoginAttempts) {
      if (now >= val.resetAt) failedLoginAttempts.delete(key);
    }
  }
  const existing = failedLoginAttempts.get(clientKey);
  if (!existing || now >= existing.resetAt) {
    failedLoginAttempts.set(clientKey, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
  } else {
    existing.count += 1;
  }
}

export async function POST(request: Request) {
  const clientKey = getClientKey(request);
  const blockedSeconds = getRemainingBlockSeconds(clientKey);
  if (blockedSeconds > 0) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan masuk gagal. Coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(blockedSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data login tidak valid." },
        { status: 400 }
      );
    }

    const { identifier, password } = parsed.data;

    const campusAuth = await authenticateViaCampusApi(identifier, password);
    let authenticatedUser = campusAuth
      ? await upsertCampusUser(campusAuth.user)
      : null;

    if (!authenticatedUser) {
      authenticatedUser = await authenticateLocalUser(identifier, password);
    }

    if (!authenticatedUser) {
      recordFailedAttempt(clientKey);
      return NextResponse.json(
        { error: "NIM / NIDN atau kata sandi tidak sesuai." },
        { status: 401 }
      );
    }

    failedLoginAttempts.delete(clientKey);

    const redirectTo = getDashboardPathForRole(authenticatedUser.role);
    const response = NextResponse.json({
      user: {
        id: authenticatedUser.id,
        identifier: authenticatedUser.identifier,
        name: authenticatedUser.name,
        role: authenticatedUser.role,
        authSource: authenticatedUser.authSource,
      },
      redirectTo,
    });

    if (campusAuth?.rawToken) {
      attachCampusTokenCookie(response, campusAuth.rawToken, request);
    }

    return attachSessionCookie(
      response,
      {
        userId: authenticatedUser.id,
        identifier: authenticatedUser.identifier,
        name: authenticatedUser.name,
        role: authenticatedUser.role,
        authSource: authenticatedUser.authSource,
      },
      request
    );
  } catch {
    return NextResponse.json(
      { error: "Terjadi gangguan saat memproses autentikasi." },
      { status: 500 }
    );
  }
}
