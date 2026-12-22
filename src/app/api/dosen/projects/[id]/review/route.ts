import { NextResponse } from "next/server";
import { ProjectStatus, Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const reviewActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    reviewNotes: z.string().trim().max(2000).optional().nullable(),
  }),
  z.object({
    action: z.literal("request_revision"),
    reviewNotes: z
      .string()
      .trim()
      .min(5, "Catatan revisi minimal 5 karakter agar mahasiswa memahami perbaikannya.")
      .max(2000),
  }),
  z.object({
    action: z.literal("update_flags"),
    isFeatured: z.boolean().optional(),
    isOpenForEstafet: z.boolean().optional(),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.DOSEN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true, supervisorId: true, status: true },
  });

  if (!project || project.supervisorId !== user.id) {
    return NextResponse.json(
      { error: "Proyek tidak ditemukan pada daftar bimbingan Anda." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reviewActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan kurasi tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.action === "approve") {
      if (project.status === ProjectStatus.ARCHIVED) {
        return NextResponse.json(
          { error: "Proyek yang sudah diarsipkan tidak dapat disetujui." },
          { status: 400 }
        );
      }

      const updated = await prisma.project.update({
        where: { id },
        data: {
          status: ProjectStatus.PUBLISHED,
          verifiedAt: new Date(),
          ...(payload.reviewNotes !== undefined
            ? { reviewNotes: payload.reviewNotes || null }
            : {}),
        },
      });
      return NextResponse.json({ project: updated });
    }

    if (payload.action === "request_revision") {
      if (project.status === ProjectStatus.ARCHIVED) {
        return NextResponse.json(
          { error: "Proyek yang diarsipkan tidak dapat diminta revisi." },
          { status: 400 }
        );
      }

      const updated = await prisma.project.update({
        where: { id },
        data: {
          status: ProjectStatus.REVISION_NEEDED,
          verifiedAt: null,
          reviewNotes: payload.reviewNotes,
        },
      });
      return NextResponse.json({ project: updated });
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(payload.isFeatured !== undefined
          ? { isFeatured: payload.isFeatured }
          : {}),
        ...(payload.isOpenForEstafet !== undefined
          ? { isOpenForEstafet: payload.isOpenForEstafet }
          : {}),
      },
    });
    return NextResponse.json({ project: updated });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses kurasi proyek." },
      { status: 500 }
    );
  }
}
