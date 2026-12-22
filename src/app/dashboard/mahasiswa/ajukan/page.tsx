import { notFound, redirect } from "next/navigation";
import { ProjectStatus, Role } from "@prisma/client";
import { getCampusTokenFromCookies, getCurrentUser } from "@/lib/auth";
import { syncCampusDosenFromApi } from "@/lib/campus-dosen";
import { parseTechStack } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import {
  AjukanKaryaWizard,
  type WizardProjectInitial,
} from "@/components/AjukanKaryaWizard";

export default async function AjukanKaryaPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; parentId?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  const params = await searchParams;
  const campusToken = await getCampusTokenFromCookies();
  await syncCampusDosenFromApi(campusToken);

  const [prodiList, yearList, supervisors, studentDirectory, estafetParentsRaw] =
    await Promise.all([
      prisma.programStudi.findMany({ orderBy: { nama: "asc" } }),
      prisma.academicYear.findMany({ orderBy: { kode: "desc" } }),
      prisma.user.findMany({
        where: { role: Role.DOSEN },
        select: { id: true, identifier: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: { role: Role.MAHASISWA, id: { not: user.id } },
        select: { id: true, identifier: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        where: { status: ProjectStatus.PUBLISHED, isOpenForEstafet: true },
        select: {
          id: true,
          slug: true,
          title: true,
          academicYear: { select: { kode: true } },
        },
        orderBy: { verifiedAt: "desc" },
      }),
    ]);

  let initialProject: WizardProjectInitial | null = null;
  if (params.edit) {
    const existing = await prisma.project.findUnique({
      where: { id: params.edit },
      include: {
        members: {
          include: {
            user: { select: { id: true, identifier: true, name: true } },
          },
          orderBy: { id: "asc" },
        },
      },
    });

    if (
      !existing ||
      !existing.members.some((m) => m.userId === user.id) ||
      (existing.status !== ProjectStatus.DRAFT &&
        existing.status !== ProjectStatus.REVISION_NEEDED)
    ) {
      notFound();
    }

    initialProject = {
      id: existing.id,
      title: existing.title,
      tagline: existing.tagline,
      problemStatement: existing.problemStatement,
      solutionDescription: existing.solutionDescription,
      type: existing.type,
      category: existing.category,
      techStack: parseTechStack(existing.techStack),
      prodiId: existing.prodiId,
      academicYearId: existing.academicYearId,
      thumbnailUrl: existing.thumbnailUrl,
      demoVideoUrl: existing.demoVideoUrl,
      liveAppUrl: existing.liveAppUrl,
      repoUrl: existing.repoUrl,
      status: existing.status,
      supervisorId: existing.supervisorId,
      reviewNotes: existing.reviewNotes,
      parentProjectId: existing.parentProjectId,
      members: existing.members,
    };
  }

  const estafetParents = estafetParentsRaw.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    academicYearKode: p.academicYear.kode,
  }));

  const validParentId = estafetParents.some((p) => p.id === params.parentId)
    ? params.parentId
    : undefined;

  return (
    <AjukanKaryaWizard
      currentUser={{
        id: user.id,
        identifier: user.identifier,
        name: user.name,
        prodiId: user.prodiId,
      }}
      initialProject={initialProject}
      prodiList={prodiList}
      yearList={yearList}
      supervisors={supervisors}
      studentDirectory={studentDirectory}
      estafetParents={estafetParents}
      initialParentId={validParentId}
    />
  );
}
