import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const yearSchema = z.object({
  kode: z.string().trim().min(4, "Kode Tahun Akademik minimal 4 karakter.").max(32),
  isActive: z.boolean().default(false),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = yearSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data Tahun Akademik tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.academicYear.findUnique({
      where: { kode: parsed.data.kode },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Tahun Akademik ${parsed.data.kode} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const year = await prisma.$transaction(async (tx) => {
      if (parsed.data.isActive) {
        await tx.academicYear.updateMany({ data: { isActive: false } });
      }
      return tx.academicYear.create({
        data: { kode: parsed.data.kode, isActive: parsed.data.isActive },
      });
    });

    return NextResponse.json({ academicYear: year }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menambah Tahun Akademik." }, { status: 500 });
  }
}
