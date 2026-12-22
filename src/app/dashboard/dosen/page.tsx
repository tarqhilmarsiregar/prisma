import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseTechStack } from "@/lib/media";
import {
  DosenDashboardClient,
  type DosenProjectItem,
} from "@/components/DosenDashboardClient";

export default async function DosenDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.DOSEN) {
    redirect("/login");
  }

  const params = await searchParams;
  const validTabs = new Set(["PENDING_REVIEW", "REVISION_NEEDED", "PUBLISHED", "ALL"]);
  const initialTab =
    params.tab && validTabs.has(params.tab)
      ? (params.tab as "PENDING_REVIEW" | "REVISION_NEEDED" | "PUBLISHED" | "ALL")
      : "PENDING_REVIEW";

  const assignedProjects = await prisma.project.findMany({
    where: { supervisorId: user.id },
    include: {
      prodi: { select: { kode: true, nama: true } },
      academicYear: { select: { kode: true } },
      members: {
        include: {
          user: { select: { id: true, identifier: true, name: true } },
        },
        orderBy: { id: "asc" },
      },
    },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
  });

  const initialProjects: DosenProjectItem[] = assignedProjects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    problemStatement: p.problemStatement,
    solutionDescription: p.solutionDescription,
    type: p.type,
    category: p.category,
    techStack: parseTechStack(p.techStack),
    thumbnailUrl: p.thumbnailUrl,
    demoVideoUrl: p.demoVideoUrl,
    status: p.status,
    reviewNotes: p.reviewNotes,
    verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
    isFeatured: p.isFeatured,
    isOpenForEstafet: p.isOpenForEstafet,
    prodi: p.prodi,
    academicYear: p.academicYear,
    members: p.members,
  }));

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <DosenDashboardClient
        dosenName={user.name}
        initialProjects={initialProjects}
        initialTab={initialTab}
      />
    </main>
  );
}
