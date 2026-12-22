import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  MahasiswaKaryaClient,
  type KaryaListItem,
} from "@/components/MahasiswaKaryaClient";

const VALID_FILTERS = new Set([
  "ALL",
  "DRAFT",
  "PENDING_REVIEW",
  "REVISION_NEEDED",
  "PUBLISHED",
]);

export default async function MahasiswaKaryaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  const params = await searchParams;
  const initialFilter =
    params.status && VALID_FILTERS.has(params.status)
      ? (params.status as
          | "ALL"
          | "DRAFT"
          | "PENDING_REVIEW"
          | "REVISION_NEEDED"
          | "PUBLISHED")
      : "ALL";

  const projectsRaw = await prisma.project.findMany({
    where: { members: { some: { userId: user.id } } },
    include: {
      prodi: { select: { kode: true, nama: true } },
      academicYear: { select: { kode: true } },
      supervisor: { select: { name: true } },
      members: {
        include: {
          user: { select: { identifier: true, name: true } },
        },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const initialProjects: KaryaListItem[] = projectsRaw.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    type: p.type,
    category: p.category,
    thumbnailUrl: p.thumbnailUrl,
    status: p.status,
    reviewNotes: p.reviewNotes,
    verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
    updatedAt: p.updatedAt.toISOString(),
    isOpenForEstafet: p.isOpenForEstafet,
    prodi: p.prodi,
    academicYear: p.academicYear,
    supervisor: p.supervisor,
    members: p.members,
  }));

  return (
    <MahasiswaKaryaClient
      initialProjects={initialProjects}
      initialFilter={initialFilter}
    />
  );
}
