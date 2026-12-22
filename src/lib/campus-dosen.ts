import { AuthSource, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

interface PortalDosenRecord {
  id: number | string;
  namaDosen: string;
  email?: string | null;
}

const SYNC_TTL_MS = 10 * 60 * 1000;
let lastSyncedAt = 0;

function extractDosenArray(body: unknown): PortalDosenRecord[] {
  const list = Array.isArray(body)
    ? body
    : body &&
        typeof body === "object" &&
        Array.isArray((body as Record<string, unknown>).data)
      ? ((body as Record<string, unknown>).data as unknown[])
      : [];

  const result: PortalDosenRecord[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const rawId = rec.id;
    const rawName = rec.namaDosen;
    if (
      (typeof rawId === "number" || typeof rawId === "string") &&
      typeof rawName === "string"
    ) {
      const cleanName = rawName.trim();
      if (!cleanName || cleanName.toUpperCase() === "DOSEN") continue;
      result.push({
        id: rawId,
        namaDosen: cleanName,
        email: typeof rec.email === "string" ? rec.email.trim().toLowerCase() : null,
      });
    }
  }
  return result;
}

export async function syncCampusDosenFromApi(
  token: string | null | undefined,
  options?: { force?: boolean }
): Promise<{ ok: boolean; syncedCount: number; error?: string }> {
  const dosenUrl = process.env.CAMPUS_DOSEN_API_URL?.trim();
  const bearerToken = token?.trim() || process.env.CAMPUS_API_TOKEN?.trim();

  if (!dosenUrl || !bearerToken) {
    return { ok: false, syncedCount: 0, error: "Token atau URL API dosen belum tersedia." };
  }

  const now = Date.now();
  if (!options?.force && now - lastSyncedAt < SYNC_TTL_MS) {
    return { ok: true, syncedCount: 0 };
  }

  try {
    const response = await fetch(dosenUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn(`[dosen-sync] Campus Dosen API returned HTTP ${response.status}.`);
      return {
        ok: false,
        syncedCount: 0,
        error: `Endpoint dosen mengembalikan status HTTP ${response.status}.`,
      };
    }

    const body: unknown = await response.json();
    const records = extractDosenArray(body);

    const existingEmails = new Map<string, string>();
    const allUsersWithEmail = await prisma.user.findMany({
      where: { email: { not: null } },
      select: { id: true, email: true, identifier: true },
    });
    for (const u of allUsersWithEmail) {
      if (u.email) existingEmails.set(u.email.toLowerCase(), u.identifier);
    }

    let syncedCount = 0;
    for (const item of records) {
      const identifier = `dosen-${String(item.id).trim()}`;
      const cleanEmail =
        item.email && item.email.includes("@") ? item.email.toLowerCase() : null;

      let safeEmail: string | null = null;
      if (cleanEmail) {
        const ownerIdentifier = existingEmails.get(cleanEmail);
        if (!ownerIdentifier || ownerIdentifier === identifier) {
          safeEmail = cleanEmail;
          existingEmails.set(cleanEmail, identifier);
        }
      }

      // Skip overwriting if this lecturer has already logged in and replaced their stub identifier
      const existingByEmail = safeEmail
        ? await prisma.user.findUnique({
            where: { email: safeEmail },
            select: { id: true, identifier: true },
          })
        : null;

      if (existingByEmail && existingByEmail.identifier !== identifier) {
        await prisma.user.update({
          where: { id: existingByEmail.id },
          data: { name: item.namaDosen },
        });
      } else {
        await prisma.user.upsert({
          where: { identifier },
          update: {
            name: item.namaDosen,
            role: Role.DOSEN,
            ...(safeEmail ? { email: safeEmail } : {}),
          },
          create: {
            identifier,
            name: item.namaDosen,
            email: safeEmail,
            passwordHash: null,
            authSource: AuthSource.CAMPUS_API,
            role: Role.DOSEN,
          },
        });
      }
      syncedCount += 1;
    }

    lastSyncedAt = Date.now();
    return { ok: true, syncedCount };
  } catch (err) {
    console.warn(
      "[dosen-sync] Campus Dosen API failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return { ok: false, syncedCount: 0, error: "Gagal terhubung ke API dosen kampus." };
  }
}
