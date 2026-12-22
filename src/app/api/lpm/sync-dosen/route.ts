import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import {
  authenticateViaCampusApi,
  getCampusTokenFromCookies,
  getCurrentUser,
} from "@/lib/auth";
import { syncCampusDosenFromApi } from "@/lib/campus-dosen";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let token = await getCampusTokenFromCookies();

  if (!token) {
    try {
      const body = (await request.json()) as {
        username?: string;
        password?: string;
      };
      if (body?.username && body?.password) {
        const campusAuth = await authenticateViaCampusApi(
          body.username.trim(),
          body.password
        );
        if (campusAuth?.rawToken) {
          token = campusAuth.rawToken;
        } else {
          return NextResponse.json(
            { error: "Login ke portal kampus gagal. Periksa username/password portal Anda." },
            { status: 401 }
          );
        }
      }
    } catch {
      // No JSON body supplied; fall through to env token or prompt user
    }
  }

  if (!token && !process.env.CAMPUS_API_TOKEN?.trim()) {
    return NextResponse.json(
      {
        synced: false,
        needsPortalAuth: true,
        error: "Masukkan kredensial portal kampus untuk mengambil daftar dosen.",
      },
      { status: 200 }
    );
  }

  const result = await syncCampusDosenFromApi(token, { force: true });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? "Sinkronisasi data dosen gagal." },
      { status: 502 }
    );
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      identifier: true,
      name: true,
      email: true,
      role: true,
      authSource: true,
      prodiId: true,
      prodi: { select: { id: true, kode: true, nama: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({
    syncedCount: result.syncedCount,
    totalDosen: users.filter((u) => u.role === Role.DOSEN).length,
    users,
  });
}
