import { NextResponse } from "next/server";
import { ProjectStatus, Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const governanceSchema = z
  .object({
    status: z.enum(["PUBLISHED", "REVISION_NEEDED", "ARCHIVED"]).optional(),
    reviewNotes: z.string().trim().max(2000).optional().nullable(),
    isFeatured: z.boolean().optional(),
    isOpenForEstafet: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.status === "REVISION_NEEDED" &&
      (!data.reviewNotes || data.reviewNotes.trim().length < 5)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["reviewNotes"],
        message: "Catatan revisi minimal 5 karakter.",
      });
    }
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
    const parsed = governanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.project.findUnique({
      where: { id },
      select: { status: true, verifiedAt: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Proyek tidak ditemukan." }, { status: 404 });
    }

    const data = parsed.data;
    if (existing.status === ProjectStatus.DRAFT && data.status === "PUBLISHED") {
      return NextResponse.json(
        { error: "Proyek masih berstatus Draf dan belum diajukan mahasiswa." },
        { status: 400 }
      );
    }

    let statusUpdate: Record<string, unknown> = {};
    if (data.status === "PUBLISHED") {
      statusUpdate = {
        status: ProjectStatus.PUBLISHED,
        verifiedAt: existing.verifiedAt ?? new Date(),
        ...(data.reviewNotes !== undefined
          ? { reviewNotes: data.reviewNotes || null }
          : {}),
      };
    } else if (data.status === "REVISION_NEEDED") {
      statusUpdate = {
        status: ProjectStatus.REVISION_NEEDED,
        verifiedAt: null,
        reviewNotes: data.reviewNotes?.trim() || null,
      };
    } else if (data.status === "ARCHIVED") {
      statusUpdate = {
        status: ProjectStatus.ARCHIVED,
      };
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...statusUpdate,
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.isOpenForEstafet !== undefined
          ? { isOpenForEstafet: data.isOpenForEstafet }
          : {}),
      },
    });

    return NextResponse.json({ project: updated });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui tata kelola proyek." }, { status: 500 });
  }
}
