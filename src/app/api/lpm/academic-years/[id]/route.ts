import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateYearSchema = z.object({
  kode: z.string().trim().min(4).max(32).optional(),
  isActive: z.boolean().optional(),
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
    const parsed = updateYearSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.isActive) {
        await tx.academicYear.updateMany({ data: { isActive: false } });
      }
      return tx.academicYear.update({
        where: { id },
        data: {
          ...(parsed.data.kode !== undefined ? { kode: parsed.data.kode } : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        },
      });
    });

    return NextResponse.json({ academicYear: updated });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui Tahun Akademik." }, { status: 500 });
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
  const projectCount = await prisma.project.count({ where: { academicYearId: id } });
  if (projectCount > 0) {
    return NextResponse.json(
      { error: "Tahun Akademik tidak dapat dihapus karena masih memiliki proyek terkait." },
      { status: 400 }
    );
  }

  await prisma.academicYear.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
