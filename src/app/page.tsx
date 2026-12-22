import Link from "next/link";
import { ProjectStatus, ProjectType, type Prisma } from "@prisma/client";
import { ArrowRight, GitFork, Mail, Play, ShieldCheck, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { parseTechStack } from "@/lib/media";
import { PROJECT_TYPE_LABELS } from "@/lib/labels";
import { AnimatedTitle } from "@/components/AnimatedTitle";
import { MotionCard } from "@/components/MotionCard";
import { ProjectCard, type ShowcaseProjectCardData } from "@/components/ProjectCard";
import { ResetHomeLink } from "@/components/ResetHomeLink";
import { ShowcaseFilters } from "@/components/ShowcaseFilters";

const VALID_PROJECT_TYPES = new Set<string>([
  "SKRIPSI",
  "PROYEK_MATKUL",
  "MAGANG",
  "KOMPETISI",
]);

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    prodi?: string;
    category?: string;
    type?: string;
    year?: string;
    estafet?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const prodiKode = params.prodi?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const typeParam = params.type?.trim() ?? "";
  const yearKode = params.year?.trim() ?? "";
  const estafetOnly = params.estafet === "1" || params.estafet === "true";
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const requestedPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [prodiList, yearList, allPublishedMeta] = await Promise.all([
    prisma.programStudi.findMany({ orderBy: { nama: "asc" } }),
    prisma.academicYear.findMany({ orderBy: { kode: "desc" } }),
    prisma.project.findMany({
      where: { status: ProjectStatus.PUBLISHED },
      select: {
        category: true,
        techStack: true,
        isOpenForEstafet: true,
      },
    }),
  ]);

  const distinctTechStacks = new Set<string>();
  const distinctCategories = new Set<string>();
  let estafetCount = 0;

  for (const item of allPublishedMeta) {
    distinctCategories.add(item.category);
    if (item.isOpenForEstafet) estafetCount += 1;
    for (const tech of parseTechStack(item.techStack)) {
      distinctTechStacks.add(tech.toLowerCase());
    }
  }

  const where: Prisma.ProjectWhereInput = {
    status: ProjectStatus.PUBLISHED,
  };

  if (prodiKode) {
    where.prodi = { kode: prodiKode };
  }
  if (category) {
    where.category = category;
  }
  if (typeParam && VALID_PROJECT_TYPES.has(typeParam)) {
    where.type = typeParam as ProjectType;
  }
  if (yearKode) {
    where.academicYear = { kode: yearKode };
  }
  if (estafetOnly) {
    where.isOpenForEstafet = true;
  }

  const rawProjects = await prisma.project.findMany({
    where,
    include: {
      prodi: { select: { kode: true, nama: true } },
      academicYear: { select: { kode: true } },
      supervisor: { select: { name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { verifiedAt: "desc" }, { createdAt: "desc" }],
  });

  const normalizedQuery = q.toLowerCase();
  const filteredProjects: ShowcaseProjectCardData[] = rawProjects
    .map((p) => ({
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
    }))
    .filter((p) => {
      if (!normalizedQuery) return true;
      const inTitle = p.title.toLowerCase().includes(normalizedQuery);
      const inTagline = p.tagline.toLowerCase().includes(normalizedQuery);
      const inCategory = p.category.toLowerCase().includes(normalizedQuery);
      const inStack = p.techStack.some((t) =>
        t.toLowerCase().includes(normalizedQuery)
      );
      return inTitle || inTagline || inCategory || inStack;
    });

  const isFiltered =
    Boolean(q) ||
    Boolean(prodiKode) ||
    Boolean(category) ||
    Boolean(typeParam) ||
    Boolean(yearKode) ||
    estafetOnly;

  const featuredProject = !isFiltered
    ? filteredProjects.find((p) => p.isFeatured) ?? null
    : null;

  const gridProjects = featuredProject
    ? filteredProjects.filter((p) => p.id !== featuredProject.id)
    : filteredProjects;

  const PAGE_SIZE = 12;
  const totalPages = Math.max(1, Math.ceil(gridProjects.length / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const paginatedProjects = gridProjects.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function buildPageHref(targetPage: number): string {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (prodiKode) sp.set("prodi", prodiKode);
    if (category) sp.set("category", category);
    if (typeParam) sp.set("type", typeParam);
    if (yearKode) sp.set("year", yearKode);
    if (estafetOnly) sp.set("estafet", "1");
    if (targetPage > 1) sp.set("page", String(targetPage));
    const qs = sp.toString();
    return qs ? `/?${qs}#katalog-proyek` : "/#katalog-proyek";
  }

  const activeYear = yearList.find((y) => y.isActive) ?? yearList[0] ?? null;

  return (
    <main id="main-content">
      <section className="border-b-2 border-[#EAB308] bg-[#0A1E47] text-white">
        <div
          data-enter
          className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8 lg:py-14"
        >
          <div className="lg:col-span-7">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#FDE047]">
              Arsip Karya Akademik
              {activeYear ? ` • Tahun Akademik ${activeYear.kode}` : ""}
            </p>

            <AnimatedTitle
              as="h1"
              text="Pusat Riset dan Inovasi Mahasiswa STMIK TIME"
              className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.5rem] lg:leading-[1.15]"
            />
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
              Setiap karya Skripsi, Proyek Mata Kuliah, Magang, dan Kompetisi
              melalui kurasi dosen pembimbing sebelum terbit di PRISMA sebagai
              portofolio mahasiswa dan arsip akreditasi LAM INFOKOM.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#katalog-proyek"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#EAB308] px-5 py-2.5 text-sm font-bold text-[#0A1E47] transition-colors hover:bg-[#FACC15]"
              >
                <span>Jelajahi Katalog Karya</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#2A4A8A] bg-[#0F2756] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#163674]"
              >
                Masuk untuk Ajukan Proyek
              </Link>
            </div>

            {allPublishedMeta.length > 0 ? (
              <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-[#1D3B76] pt-5">
                <div>
                  <dt className="text-xs font-medium text-slate-300">
                    Terverifikasi
                  </dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {allPublishedMeta.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-300">
                    Tech Stack Aktif
                  </dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {distinctTechStacks.size}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-300">
                    Siap Estafet v2.0
                  </dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums text-[#FDE047]">
                    {estafetCount}
                  </dd>
                </div>
              </dl>
            ) : (
              <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-[#1D3B76] pt-5">
                <div>
                  <dt className="text-xs font-medium text-slate-300">
                    Program Studi
                  </dt>
                  <dd
                    translate="no"
                    className="mt-1 text-sm font-bold text-white sm:text-base"
                  >
                    {prodiList.map((p) => p.kode).join(" • ") || "TI • SI"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-300">
                    Penjaminan Mutu
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-white sm:text-base">
                    Kurasi Dosen
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-300">
                    Standar Arsip
                  </dt>
                  <dd
                    translate="no"
                    className="mt-1 text-sm font-bold text-[#FDE047] sm:text-base"
                  >
                    LAM INFOKOM
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#23437F] bg-[#0F2756] p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FDE047]">
                Alur Kurasi &amp; Portofolio PRISMA
              </p>
              <ol className="mt-4 space-y-3">
                <li className="flex items-start gap-3 rounded-lg border border-[#1D3B76] bg-[#132E66]/70 p-3">
                  <span
                    translate="no"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EAB308] font-mono text-xs font-bold text-[#0A1E47]"
                  >
                    01
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      Ajukan Karya &amp; Anggota Tim
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                      Lengkapi rumusan masalah, tech stack, serta demo aplikasi.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-lg border border-[#1D3B76] bg-[#132E66]/70 p-3">
                  <span
                    translate="no"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#34599E] bg-[#0A1E47] font-mono text-xs font-bold text-[#FDE047]"
                  >
                    02
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      Kurasi Dosen Pembimbing
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                      Validasi akademik 1-klik atau catatan revisi terarah.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-lg border border-[#1D3B76] bg-[#132E66]/70 p-3">
                  <span
                    translate="no"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#34599E] bg-[#0A1E47] font-mono text-xs font-bold text-[#FDE047]"
                  >
                    03
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      Terbit, Portofolio NIM &amp; Estafet
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                      Siap dicetak untuk bukti terbit, portofolio publik, dan akreditasi.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <div
        id="katalog-proyek"
        className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8"
      >
        <ShowcaseFilters
          current={{
            q,
            prodi: prodiKode,
            category,
            type: typeParam,
            year: yearKode,
            estafet: estafetOnly,
          }}
          prodiList={prodiList}
          yearList={yearList}
          categories={Array.from(distinctCategories).sort()}
        />

        {featuredProject && (
          <section aria-labelledby="featured-heading">
            <div className="mb-3 flex items-center gap-2">
              <Star className="h-4 w-4 text-[#EAB308] fill-[#EAB308]" aria-hidden="true" />
              <h2
                id="featured-heading"
                className="text-base font-bold uppercase tracking-wide text-[#0A1E47]"
              >
                Karya Unggulan (Featured)
              </h2>
            </div>

            <MotionCard
              hoverable
              className="group overflow-hidden rounded-xl border border-[#EAB308]/70 bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#EAB308] hover:shadow-md"
            >
              <div className="grid lg:grid-cols-12">
                <Link
                  href={`/showcase/${featuredProject.slug}`}
                  className="relative block aspect-video w-full overflow-hidden bg-slate-900 lg:col-span-5 lg:aspect-auto lg:min-h-[250px]"
                >
                  <img
                    src={featuredProject.thumbnailUrl}
                    alt={`Karya unggulan ${featuredProject.title}`}
                    width={800}
                    height={450}
                    fetchPriority="high"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  {featuredProject.demoVideoUrl?.trim() && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>Video Demo</span>
                    </span>
                  )}
                </Link>

                <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#EAB308]/60 bg-[#EAB308]/15 px-2.5 py-0.5 text-xs font-bold text-[#0A1E47]">
                        <Star className="h-3 w-3 fill-current text-[#CA8A04]" aria-hidden="true" />
                        <span>Unggulan Kampus</span>
                      </span>
                      <span
                        translate="no"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Verified by STMIK TIME</span>
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                        {PROJECT_TYPE_LABELS[featuredProject.type]}
                      </span>
                      {featuredProject.isOpenForEstafet && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-900">
                          <GitFork className="h-3 w-3 text-blue-700" aria-hidden="true" />
                          <span>Siap Estafet</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 text-xl font-bold leading-snug text-[#0A1E47]">
                      <Link
                        href={`/showcase/${featuredProject.slug}`}
                        className="inline-flex min-h-[44px] items-center hover:text-[#0E4DA4]"
                      >
                        {featuredProject.title}
                      </Link>
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {featuredProject.tagline}
                    </p>

                    {featuredProject.techStack.length > 0 && (
                      <ul
                        aria-label="Tech stack unggulan"
                        translate="no"
                        className="mt-4 flex flex-nowrap items-center gap-1.5 overflow-hidden"
                      >
                        {featuredProject.techStack.slice(0, 3).map((tech) => (
                          <li
                            key={tech}
                            className="max-w-[125px] truncate whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                          >
                            {tech}
                          </li>
                        ))}
                        {featuredProject.techStack.length > 3 && (
                          <li className="shrink-0 whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            +{featuredProject.techStack.length - 3}
                          </li>
                        )}
                      </ul>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
                    <div className="min-w-0 space-y-0.5 text-slate-600">
                      <p className="font-medium text-slate-800">
                        {featuredProject.prodi.nama} • {featuredProject.academicYear.kode}
                      </p>
                      <p>Pembimbing: {featuredProject.supervisor.name}</p>
                    </div>
                    <Link
                      href={`/showcase/${featuredProject.slug}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#0E4DA4] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A3B80]"
                    >
                      <span>Lihat Detail</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </MotionCard>
          </section>
        )}

        <section aria-labelledby="gallery-heading">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <AnimatedTitle
              as="h2"
              id="gallery-heading"
              text={isFiltered ? "Hasil Pencarian Karya" : "Katalog Proyek Terverifikasi"}
              className="text-xl font-bold text-slate-900"
            />
            <p className="text-sm text-slate-600">
              Menampilkan{" "}
              <span className="font-semibold tabular-nums text-slate-900">
                {filteredProjects.length}
              </span>{" "}
              proyek
            </p>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <h3 className="text-lg font-semibold text-slate-900">
                {isFiltered
                  ? "Tidak ada proyek yang sesuai dengan filter Anda"
                  : "Belum ada proyek yang dipublikasikan"}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                {isFiltered
                  ? "Ubah kata kunci pencarian atau reset filter untuk melihat seluruh karya terverifikasi."
                  : "Karya mahasiswa akan tampil di sini setelah diverifikasi oleh dosen pembimbing."}
              </p>
              {isFiltered ? (
                <div className="mt-5">
                  <ResetHomeLink className="inline-flex min-h-[44px] items-center rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800">
                    Reset Semua Filter
                  </ResetHomeLink>
                </div>
              ) : (
                <div className="mt-5">
                  <Link
                    href="/login"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0E4DA4] px-5 text-sm font-semibold text-white hover:bg-[#0A3B80]"
                  >
                    Ajukan Karya Pertama
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedProjects.map((project, index) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    index={index}
                    priorityImage={!featuredProject && currentPage === 1 && index === 0}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Navigasi halaman katalog"
                  className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <p className="text-sm text-slate-600">
                    Halaman{" "}
                    <span className="font-semibold tabular-nums text-slate-900">
                      {currentPage}
                    </span>{" "}
                    dari{" "}
                    <span className="font-semibold tabular-nums text-slate-900">
                      {totalPages}
                    </span>
                  </p>
                  <div className="flex items-center gap-2">
                    {currentPage > 1 ? (
                      <Link
                        href={buildPageHref(currentPage - 1)}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Sebelumnya
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-400"
                      >
                        Sebelumnya
                      </span>
                    )}
                    {currentPage < totalPages ? (
                      <Link
                        href={buildPageHref(currentPage + 1)}
                        className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80]"
                      >
                        Berikutnya
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-400"
                      >
                        Berikutnya
                      </span>
                    )}
                  </div>
                </nav>
              )}
            </>
          )}
        </section>

        <section
          aria-labelledby="industry-callout-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E4DA4]">
                Kemitraan Industri &amp; UMKM
              </p>
              <h2
                id="industry-callout-heading"
                className="mt-1 text-lg font-bold text-[#0A1E47] sm:text-xl"
              >
                Tertarik berkolaborasi atau merekrut talenta STMIK TIME?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Hubungi tim kemitraan kampus untuk proyek terapan UMKM, program
                magang industri, atau rekrutmen lulusan berbasis portofolio
                terverifikasi PRISMA.
              </p>
            </div>
            <div className="shrink-0">
              <a
                href="mailto:info@stmik-time.ac.id?subject=Kolaborasi%20Industri%20%26%20Rekrutmen%20Talenta%20PRISMA"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0A1E47] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0E4DA4]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Hubungi Kemitraan Kampus</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
