import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectStatus, Role } from "@prisma/client";
import { ArrowLeft, ExternalLink, GraduationCap } from "lucide-react";
import { isSafeHttpUrl, parseTechStack } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { AnimatedTitle } from "@/components/AnimatedTitle";
import { ProjectCard, type ShowcaseProjectCardData } from "@/components/ProjectCard";

export default async function TalentaDetailPage({
  params,
}: {
  params: Promise<{ nim: string }>;
}) {
  const { nim } = await params;
  const decodedNim = decodeURIComponent(nim).trim();

  const student = await prisma.user.findUnique({
    where: { identifier: decodedNim },
    select: {
      id: true,
      identifier: true,
      name: true,
      role: true,
      bio: true,
      linkedinUrl: true,
      githubUrl: true,
      prodi: { select: { kode: true, nama: true } },
    },
  });

  if (!student || student.role !== Role.MAHASISWA) {
    notFound();
  }

  const publishedProjectsRaw = await prisma.project.findMany({
    where: {
      status: ProjectStatus.PUBLISHED,
      members: { some: { userId: student.id } },
    },
    include: {
      prodi: { select: { kode: true, nama: true } },
      academicYear: { select: { kode: true } },
      supervisor: { select: { name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { verifiedAt: "desc" }, { createdAt: "desc" }],
  });

  const projects: ShowcaseProjectCardData[] = publishedProjectsRaw.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    type: p.type,
    category: p.category,
    techStack: parseTechStack(p.techStack),
    thumbnailUrl: p.thumbnailUrl,
    demoVideoUrl: p.demoVideoUrl,
    isFeatured: p.isFeatured,
    isOpenForEstafet: p.isOpenForEstafet,
    prodi: p.prodi,
    academicYear: p.academicYear,
    supervisor: p.supervisor,
  }));

  const safeLinkedin = isSafeHttpUrl(student.linkedinUrl);
  const safeGithub = isSafeHttpUrl(student.githubUrl);

  return (
    <main id="main-content" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Galeri Karya</span>
        </Link>
      </div>

      <section className="rounded-xl border border-[#23437F] border-b-2 border-b-[#EAB308] bg-[#0A1E47] p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                translate="no"
                className="rounded-md border border-[#EAB308]/60 bg-[#EAB308]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FDE047]"
              >
                NIM {student.identifier}
              </span>
              {student.prodi && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#163674] px-2.5 py-1 text-xs font-semibold text-slate-100">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {student.prodi.nama} ({student.prodi.kode})
                  </span>
                </span>
              )}
            </div>

            <AnimatedTitle
              as="h1"
              text={student.name}
              className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl"
            />

            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-200 sm:text-base">
              {student.bio ||
                "Mahasiswa STMIK TIME Medan yang berkontribusi pada arsip karya akademik terverifikasi PRISMA."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {safeLinkedin && (
              <a
                href={safeLinkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white px-4 text-sm font-semibold text-[#0A1E47] transition-colors hover:bg-slate-100"
              >
                <span>LinkedIn</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {safeGithub && (
              <a
                href={safeGithub}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#2A4A8A] bg-[#0F2756] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#163674]"
              >
                <span>GitHub</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="talenta-projects-heading" className="mt-10">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <AnimatedTitle
            as="h2"
            id="talenta-projects-heading"
            text="Karya Terverifikasi PRISMA"
            className="text-xl font-bold text-slate-900"
          />
          <p className="text-sm text-slate-600">
            Menampilkan{" "}
            <span className="font-semibold tabular-nums text-slate-900">
              {projects.length}
            </span>{" "}
            karya terbit
          </p>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="text-base font-bold text-slate-900">
              Belum ada karya yang dipublikasikan
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Karya akan muncul di halaman talenta ini setelah lolos kurasi dan
              verifikasi dosen pembimbing.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => (
              <ProjectCard key={project.id} project={project} index={index} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
