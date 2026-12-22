import { NextResponse } from "next/server";
import { ProjectStatus, Role, type Prisma } from "@prisma/client";
import { getCampusTokenFromCookies, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  PROJECT_WITH_RELATIONS_INCLUDE,
  projectPayloadSchema,
  resolveProjectMutationError,
  resolveTeammateCampusProfiles,
  syncProjectMembers,
  validateProjectRelations,
} from "@/lib/project-payload";

async function generateUniqueSlug(title: string): Promise<string> {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || "proyek-time";

  const existing = await prisma.project.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;

  for (let i = 0; i < 5; i += 1) {
    const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const conflict = await prisma.project.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!conflict) return candidate;
  }

  return `${base}-${Date.now()}`;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
    const validation = await validateProjectRelations(data);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const campusToken = await getCampusTokenFromCookies();
    const resolvedTeammates = await resolveTeammateCampusProfiles(
      user.identifier,
      data.members,
      campusToken
    );

    const slug = await generateUniqueSlug(data.title);
    const nextStatus =
      data.submitAction === "SUBMIT"
        ? ProjectStatus.PENDING_REVIEW
        : ProjectStatus.DRAFT;

    const dedupTechStack = Array.from(
      new Set(data.techStack.map((t) => t.trim()).filter(Boolean))
    );

    const created = await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          slug,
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

      await syncProjectMembers(
        tx,
        project.id,
        { id: user.id, identifier: user.identifier },
        data.creatorRoleInTeam,
        data.members,
        resolvedTeammates
      );

      return tx.project.findUnique({
        where: { id: project.id },
        include: PROJECT_WITH_RELATIONS_INCLUDE,
      });
    });

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (error) {
    console.error("[api/projects POST] Failed to create project:", error);
    const resolved = resolveProjectMutationError(error, "Gagal menyimpan proyek.");
    return NextResponse.json(
      { error: resolved.message },
      { status: resolved.status }
    );
  }
}
