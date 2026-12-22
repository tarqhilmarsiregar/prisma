import { unlink } from "fs/promises";
import path from "path";
import { AuthSource, Prisma, ProjectStatus, ProjectType, Role } from "@prisma/client";
import { z } from "zod";
import { fetchCampusStudentProfile, resolveOrEnsureProdiId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSafeHttpUrl, toEmbedVideoUrl } from "@/lib/media";

export const memberInputSchema = z.object({
  identifier: z.string().trim().min(3, "NIM anggota minimal 3 karakter.").max(50),
  name: z.string().trim().min(2, "Nama anggota minimal 2 karakter.").max(120),
  roleInTeam: z.string().trim().min(2, "Peran tim wajib diisi.").max(80),
});

export const projectPayloadSchema = z
  .object({
    title: z.string().trim().min(3, "Judul proyek minimal 3 karakter.").max(180),
    tagline: z.string().trim().max(280).default(""),
    problemStatement: z.string().trim().max(5000).default(""),
    solutionDescription: z.string().trim().max(5000).default(""),
    type: z.nativeEnum(ProjectType),
    category: z.string().trim().min(2, "Kategori wajib dipilih.").max(80),
    techStack: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
    prodiId: z.string().trim().min(1, "Program Studi wajib dipilih."),
    academicYearId: z.string().trim().min(1, "Tahun Akademik wajib dipilih."),
    thumbnailUrl: z.string().trim().max(1000, "URL thumbnail terlalu panjang.").default(""),
    demoVideoUrl: z.string().trim().max(1000, "URL Video Demo terlalu panjang.").default(""),
    liveAppUrl: z.string().trim().max(1000, "URL Aplikasi Live terlalu panjang.").optional().nullable(),
    repoUrl: z.string().trim().max(1000, "URL Repositori terlalu panjang.").optional().nullable(),
    supervisorId: z.string().trim().min(1, "Dosen Pembimbing wajib dipilih."),
    parentProjectId: z.string().trim().optional().nullable(),
    creatorRoleInTeam: z.string().trim().min(2).max(80).default("Lead Developer"),
    members: z.array(memberInputSchema).max(10).default([]),
    submitAction: z.enum(["DRAFT", "SUBMIT"]).default("DRAFT"),
  })
  .superRefine((data, ctx) => {
    if (data.submitAction === "SUBMIT") {
      if (data.title.length < 5) {
        ctx.addIssue({
          code: "custom",
          path: ["title"],
          message: "Judul proyek minimal 5 karakter.",
        });
      }
      if (data.tagline.length < 10) {
        ctx.addIssue({
          code: "custom",
          path: ["tagline"],
          message: "Tagline minimal 10 karakter.",
        });
      }
      if (data.problemStatement.length < 20) {
        ctx.addIssue({
          code: "custom",
          path: ["problemStatement"],
          message: "Rumusan masalah minimal 20 karakter.",
        });
      }
      if (data.solutionDescription.length < 20) {
        ctx.addIssue({
          code: "custom",
          path: ["solutionDescription"],
          message: "Deskripsi solusi minimal 20 karakter.",
        });
      }
      if (data.techStack.length < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["techStack"],
          message: "Tambahkan minimal 1 Tech Stack.",
        });
      }
      if (!data.thumbnailUrl) {
        ctx.addIssue({
          code: "custom",
          path: ["thumbnailUrl"],
          message: "Thumbnail proyek wajib diunggah.",
        });
      }
      if (!data.demoVideoUrl) {
        ctx.addIssue({
          code: "custom",
          path: ["demoVideoUrl"],
          message: "URL Video Demo wajib diisi.",
        });
      }
    }
  });

export type ProjectPayloadInput = z.infer<typeof projectPayloadSchema>;

export function isValidThumbnailPath(url: string): boolean {
  if (url.startsWith("/api/uploads/") || url.startsWith("/uploads/")) {
    return !url.includes("..");
  }
  return isSafeHttpUrl(url) !== null;
}

const LOCAL_UPLOAD_RE = /^\/(?:api\/)?uploads\/(thumb-[a-zA-Z0-9_-]+\.(?:png|jpg|jpeg|webp))$/;

export async function deleteLocalUploadIfUnused(
  thumbnailUrl: string,
  excludeProjectId?: string
): Promise<void> {
  const match = thumbnailUrl.match(LOCAL_UPLOAD_RE);
  if (!match?.[1]) return;

  const remainingRefs = await prisma.project.count({
    where: {
      thumbnailUrl,
      ...(excludeProjectId ? { id: { not: excludeProjectId } } : {}),
    },
  });
  if (remainingRefs > 0) return;

  const targetPath = path.join(process.cwd(), "public", "uploads", match[1]);
  await unlink(targetPath).catch(() => {});
}

export async function validateProjectRelations(
  data: ProjectPayloadInput,
  currentProjectId?: string
): Promise<{ error?: string; liveUrl: string | null; repoUrl: string | null }> {
  if (data.thumbnailUrl && !isValidThumbnailPath(data.thumbnailUrl)) {
    return { error: "URL thumbnail tidak valid.", liveUrl: null, repoUrl: null };
  }

  if (data.demoVideoUrl && !toEmbedVideoUrl(data.demoVideoUrl)) {
    return {
      error: "URL Video Demo harus berupa tautan YouTube atau Google Drive yang valid.",
      liveUrl: null,
      repoUrl: null,
    };
  }

  const liveUrl = data.liveAppUrl ? isSafeHttpUrl(data.liveAppUrl) : null;
  if (data.liveAppUrl && !liveUrl) {
    return {
      error: "URL Aplikasi Live harus dimulai dengan http:// atau https://.",
      liveUrl: null,
      repoUrl: null,
    };
  }

  const repoUrl = data.repoUrl ? isSafeHttpUrl(data.repoUrl) : null;
  if (data.repoUrl && !repoUrl) {
    return {
      error: "URL Repositori harus dimulai dengan http:// atau https://.",
      liveUrl: null,
      repoUrl: null,
    };
  }

  const [prodi, academicYear, supervisor] = await Promise.all([
    prisma.programStudi.findUnique({ where: { id: data.prodiId } }),
    prisma.academicYear.findUnique({ where: { id: data.academicYearId } }),
    prisma.user.findUnique({ where: { id: data.supervisorId } }),
  ]);

  if (!prodi) {
    return { error: "Program Studi tidak ditemukan.", liveUrl: null, repoUrl: null };
  }
  if (!academicYear) {
    return { error: "Tahun Akademik tidak ditemukan.", liveUrl: null, repoUrl: null };
  }
  if (!supervisor || supervisor.role !== Role.DOSEN) {
    return { error: "Dosen Pembimbing tidak valid.", liveUrl: null, repoUrl: null };
  }

  if (data.parentProjectId) {
    if (currentProjectId && data.parentProjectId === currentProjectId) {
      return {
        error: "Proyek tidak dapat merujuk dirinya sendiri sebagai induk Estafet.",
        liveUrl: null,
        repoUrl: null,
      };
    }
    const parent = await prisma.project.findUnique({
      where: { id: data.parentProjectId },
      select: { status: true, isOpenForEstafet: true },
    });
    if (!parent || parent.status !== ProjectStatus.PUBLISHED || !parent.isOpenForEstafet) {
      return {
        error: "Proyek induk Estafet tidak valid atau belum terbuka untuk lanjutan.",
        liveUrl: null,
        repoUrl: null,
      };
    }
  }

  return { liveUrl, repoUrl };
}

export interface ResolvedTeammateCampusData {
  name: string;
  prodiId: string | null;
  email: string | null;
}

export async function resolveTeammateCampusProfiles(
  creatorIdentifier: string,
  members: ProjectPayloadInput["members"],
  campusToken: string | null
): Promise<Map<string, ResolvedTeammateCampusData>> {
  const result = new Map<string, ResolvedTeammateCampusData>();
  const seen = new Set<string>([creatorIdentifier]);

  await Promise.all(
    members.map(async (teammate) => {
      if (seen.has(teammate.identifier)) return;
      seen.add(teammate.identifier);

      const profile = await fetchCampusStudentProfile(
        teammate.identifier,
        campusToken
      );
      if (!profile) return;

      const prodiId = await resolveOrEnsureProdiId(profile.kodeProgramStudi);
      result.set(teammate.identifier, {
        name: profile.namaMahasiswa || teammate.name,
        prodiId,
        email: profile.email?.trim().toLowerCase() || null,
      });
    })
  );

  return result;
}

export async function syncProjectMembers(
  tx: Prisma.TransactionClient,
  projectId: string,
  creator: { id: string; identifier: string },
  creatorRoleInTeam: string,
  members: ProjectPayloadInput["members"],
  resolvedProfiles?: Map<string, ResolvedTeammateCampusData>
) {
  const seenIdentifiers = new Set<string>([creator.identifier]);
  await tx.projectMember.create({
    data: {
      projectId,
      userId: creator.id,
      roleInTeam: creatorRoleInTeam,
    },
  });

  for (const teammate of members) {
    if (seenIdentifiers.has(teammate.identifier)) continue;
    seenIdentifiers.add(teammate.identifier);

    const campusData = resolvedProfiles?.get(teammate.identifier);
    const officialName = campusData?.name ?? teammate.name;
    const officialProdiId = campusData?.prodiId ?? null;
    let createEmail: string | null = campusData?.email ?? null;
    if (createEmail) {
      const emailOwner = await tx.user.findUnique({
        where: { email: createEmail },
        select: { identifier: true },
      });
      if (emailOwner && emailOwner.identifier !== teammate.identifier) {
        createEmail = null;
      }
    }

    const teammateUser = await tx.user.upsert({
      where: { identifier: teammate.identifier },
      update: {
        ...(campusData?.name ? { name: campusData.name } : {}),
        ...(officialProdiId ? { prodiId: officialProdiId } : {}),
      },
      create: {
        identifier: teammate.identifier,
        name: officialName,
        email: createEmail,
        authSource: AuthSource.CAMPUS_API,
        role: Role.MAHASISWA,
        passwordHash: null,
        prodiId: officialProdiId,
      },
    });

    await tx.projectMember.create({
      data: {
        projectId,
        userId: teammateUser.id,
        roleInTeam: teammate.roleInTeam,
      },
    });
  }
}

export function resolveProjectMutationError(
  error: unknown,
  fallbackMessage: string
): { message: string; status: number } {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2000") {
      return {
        message: "Salah satu kolom teks atau tautan melebihi batas panjang database.",
        status: 400,
      };
    }
    if (error.code === "P2002") {
      return {
        message: "Terjadi duplikasi data (slug atau akun anggota tim sudah terdaftar).",
        status: 400,
      };
    }
    if (error.code === "P2003") {
      return {
        message: "Referensi Program Studi, Tahun Akademik, atau Dosen Pembimbing tidak valid.",
        status: 400,
      };
    }
  }
  return { message: fallbackMessage, status: 500 };
}

export const PROJECT_WITH_RELATIONS_INCLUDE = {
  prodi: true,
  academicYear: true,
  supervisor: { select: { id: true, name: true, identifier: true } },
  parentProject: { select: { id: true, slug: true, title: true } },
  members: {
    include: {
      user: { select: { id: true, identifier: true, name: true } },
    },
    orderBy: { id: "asc" as const },
  },
} satisfies Prisma.ProjectInclude;
