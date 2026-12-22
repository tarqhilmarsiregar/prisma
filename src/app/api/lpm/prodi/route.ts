import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const prodiSchema = z.object({
  kode: z.string().trim().min(2, "Kode Prodi minimal 2 karakter.").max(16),
  nama: z.string().trim().min(3, "Nama Prodi minimal 3 karakter.").max(120),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = prodiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data Prodi tidak valid." },
        { status: 400 }
      );
    }

    const kode = parsed.data.kode.toUpperCase();
    const existing = await prisma.programStudi.findUnique({ where: { kode } });
    if (existing) {
      return NextResponse.json(
        { error: `Kode Program Studi ${kode} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const prodi = await prisma.programStudi.create({
      data: { kode, nama: parsed.data.nama },
    });
    return NextResponse.json({ prodi }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menambah Program Studi." }, { status: 500 });
  }
}
