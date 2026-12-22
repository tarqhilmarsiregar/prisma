import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateProdiSchema = z.object({
  kode: z.string().trim().min(2).max(16).optional(),
  nama: z.string().trim().min(3).max(120).optional(),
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
    const parsed = updateProdiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data Prodi tidak valid." },
        { status: 400 }
      );
    }

    const prodi = await prisma.programStudi.update({
      where: { id },
      data: {
        ...(parsed.data.kode ? { kode: parsed.data.kode.toUpperCase() } : {}),
        ...(parsed.data.nama ? { nama: parsed.data.nama } : {}),
      },
    });
    return NextResponse.json({ prodi });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui Program Studi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const projectCount = await prisma.project.count({ where: { prodiId: id } });
  if (projectCount > 0) {
    return NextResponse.json(
      { error: "Program Studi tidak dapat dihapus karena masih memiliki proyek terkait." },
      { status: 400 }
    );
  }

  await prisma.programStudi.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
