import { AuthSource, ProjectStatus, ProjectType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface AdminProdiItem {
  id: string;
  kode: string;
  nama: string;
  _count: { projects: number; users: number };
}

export interface AdminYearItem {
  id: string;
  kode: string;
  isActive: boolean;
  _count: { projects: number };
}

export interface AdminUserItem {
  id: string;
  identifier: string;
  name: string;
  email: string | null;
  role: Role;
  authSource: AuthSource;
  prodiId: string | null;
  prodi: { id: string; kode: string; nama: string } | null;
}

export interface AdminProjectItem {
  id: string;
  slug: string;
  title: string;
  type: ProjectType;
  category: string;
  status: ProjectStatus;
  reviewNotes: string | null;
  verifiedAt: string | null;
  isFeatured: boolean;
  isOpenForEstafet: boolean;
  prodiId: string;
  academicYearId: string;
  prodi: { kode: string; nama: string };
  academicYear: { kode: string };
  supervisor: { name: string };
  members: Array<{ user: { name: string; identifier: string } }>;
}

/**
 * Fetches program studi rows with user and project counts for Admin pages.
 */
export async function getAdminProdiList(): Promise<AdminProdiItem[]> {
  return prisma.programStudi.findMany({
    include: { _count: { select: { projects: true, users: true } } },
    orderBy: { nama: "asc" },
  });
}

/**
 * Fetches academic years ordered descending for Admin pages.
 */
export async function getAdminYearList(): Promise<AdminYearItem[]> {
  return prisma.academicYear.findMany({
    include: { _count: { select: { projects: true } } },
    orderBy: { kode: "desc" },
  });
}

/**
 * Fetches registered users without exposing password hashes.
 */
export async function getAdminUserList(): Promise<AdminUserItem[]> {
  return prisma.user.findMany({
    select: {
      id: true,
      identifier: true,
      name: true,
      email: true,
      role: true,
      authSource: true,
      prodiId: true,
      prodi: { select: { id: true, kode: true, nama: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
}

/**
 * Fetches projects with prodi, academic year, supervisor, and members serialized for Client Components.
 */
export async function getAdminProjects(): Promise<AdminProjectItem[]> {
  const rows = await prisma.project.findMany({
    include: {
      prodi: { select: { kode: true, nama: true } },
      academicYear: { select: { kode: true } },
      supervisor: { select: { name: true } },
      members: {
        include: {
          user: { select: { name: true, identifier: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    type: p.type,
    category: p.category,
    status: p.status,
    reviewNotes: p.reviewNotes,
    verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
    isFeatured: p.isFeatured,
    isOpenForEstafet: p.isOpenForEstafet,
    prodiId: p.prodiId,
    academicYearId: p.academicYearId,
    prodi: p.prodi,
    academicYear: p.academicYear,
    supervisor: p.supervisor,
    members: p.members,
  }));
}
