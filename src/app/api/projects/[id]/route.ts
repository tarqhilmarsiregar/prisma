import { NextResponse } from "next/server";
import { ProjectStatus, Role, type Prisma } from "@prisma/client";
import { getCampusTokenFromCookies, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  PROJECT_WITH_RELATIONS_INCLUDE,
  deleteLocalUploadIfUnused,
  projectPayloadSchema,
  resolveProjectMutationError,
  resolveTeammateCampusProfiles,
  syncProjectMembers,
  validateProjectRelations,
} from "@/lib/project-payload";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.project.findUnique({
    where: { id },
    include: { members: true },
  });

  if (!existing || !existing.members.some((m) => m.userId === user.id)) {
    return NextResponse.json({ error: "Proyek tidak ditemukan." }, { status: 404 });
  }

  if (
    existing.status !== ProjectStatus.DRAFT &&
    existing.status !== ProjectStatus.REVISION_NEEDED
  ) {
    return NextResponse.json(
      { error: "Proyek yang sedang direview atau sudah terpublikasi tidak dapat diedit." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const parsed = projectPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data proyek tidak valid." },
        { status: 400 }
      );
    }

    const data = {
      ...parsed.data,
      prodiId: user.prodiId ?? parsed.data.prodiId,
    };
    const validation = await validateProjectRelations(data, id);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const campusToken = await getCampusTokenFromCookies();
    const resolvedTeammates = await resolveTeammateCampusProfiles(
      user.identifier,
      data.members,
      campusToken
    );

    const nextStatus =
      data.submitAction === "SUBMIT"
        ? ProjectStatus.PENDING_REVIEW
        : ProjectStatus.DRAFT;

    const dedupTechStack = Array.from(
      new Set(data.techStack.map((t) => t.trim()).filter(Boolean))
    );

    const updated = await prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id },
        data: {
          title: data.title,
          tagline: data.tagline,
          problemStatement: data.problemStatement,
          solutionDescription: data.solutionDescription,
          type: data.type,
          category: data.category,
          techStack: dedupTechStack as Prisma.InputJsonValue,
          prodiId: data.prodiId,
          academicYearId: data.academicYearId,
          thumbnailUrl: data.thumbnailUrl,
          demoVideoUrl: data.demoVideoUrl,
          liveAppUrl: validation.liveUrl,
          repoUrl: validation.repoUrl,
          status: nextStatus,
          supervisorId: data.supervisorId,
          parentProjectId: data.parentProjectId || null,
        },
      });

      await tx.projectMember.deleteMany({ where: { projectId: id } });
      await syncProjectMembers(
        tx,
        id,
        { id: user.id, identifier: user.identifier },
        data.creatorRoleInTeam,
        data.members,
        resolvedTeammates
      );

      return tx.project.findUnique({
        where: { id },
        include: PROJECT_WITH_RELATIONS_INCLUDE,
      });
    });

    if (existing.thumbnailUrl && existing.thumbnailUrl !== data.thumbnailUrl) {
      await deleteLocalUploadIfUnused(existing.thumbnailUrl, id);
    }

    return NextResponse.json({ project: updated });
  } catch (error) {
    console.error("[api/projects PATCH] Failed to update project:", error);
    const resolved = resolveProjectMutationError(error, "Gagal memperbarui proyek.");
    return NextResponse.json(
      { error: resolved.message },
      { status: resolved.status }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.project.findUnique({
    where: { id },
    include: { members: true },
  });

  if (!existing || !existing.members.some((m) => m.userId === user.id)) {
    return NextResponse.json({ error: "Proyek tidak ditemukan." }, { status: 404 });
  }

  if (existing.status !== ProjectStatus.DRAFT) {
    return NextResponse.json(
      { error: "Hanya proyek berstatus Draf yang dapat dihapus." },
      { status: 400 }
    );
  }

  await prisma.project.delete({ where: { id } });
  if (existing.thumbnailUrl) {
    await deleteLocalUploadIfUnused(existing.thumbnailUrl);
  }
  return NextResponse.json({ ok: true });
}
