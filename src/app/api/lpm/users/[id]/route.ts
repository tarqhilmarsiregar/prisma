import { NextResponse } from "next/server";
import { AuthSource, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.nativeEnum(Role).optional(),
  prodiId: z.string().trim().nullable().optional(),
  authSource: z.nativeEnum(AuthSource).optional(),
  newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter.").optional().or(z.literal("")),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (id === user.id && data.role && data.role !== Role.ADMIN_LPM) {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan peran akun sendiri." },
        { status: 400 }
      );
    }

    const existingTarget = await prisma.user.findUnique({
      where: { id },
      select: { id: true, authSource: true, role: true, prodiId: true },
    });
    if (!existingTarget) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    const isCampusStudent =
      existingTarget.authSource === AuthSource.CAMPUS_API &&
      existingTarget.role === Role.MAHASISWA;
    const lockCampusProdi = isCampusStudent && existingTarget.prodiId !== null;

    const passwordHash =
      data.newPassword && data.newPassword.length >= 8
        ? await bcrypt.hash(data.newPassword, 10)
        : undefined;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(!isCampusStudent && data.name !== undefined ? { name: data.name } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(!lockCampusProdi && data.prodiId !== undefined
          ? { prodiId: data.prodiId || null }
          : {}),
        ...(data.authSource !== undefined ? { authSource: data.authSource } : {}),
        ...(passwordHash !== undefined
          ? { passwordHash, authSource: AuthSource.LOCAL }
          : {}),
      },
      select: {
        id: true,
        identifier: true,
        name: true,
        email: true,
        role: true,
        authSource: true,
        prodiId: true,
        prodi: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui pengguna." }, { status: 500 });
  }
}
