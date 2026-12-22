import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { ProjectStatus } from "@prisma/client";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  GitBranch,
  GitFork,
  GraduationCap,
  ShieldCheck,
  Users,
  VideoOff,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeHttpUrl, parseTechStack, toEmbedVideoUrl } from "@/lib/media";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  formatIndonesianDate,
} from "@/lib/labels";
import { AnimatedTitle } from "@/components/AnimatedTitle";
import { CopyPermalinkButton } from "@/components/CopyPermalinkButton";
import { MotionCard } from "@/components/MotionCard";

function stripRedundantHeading(text: string, titles: string[]): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const lines = normalized.split("\n");
  if (lines.length === 0) return "";

  const first = lines[0]?.trim() ?? "";
  const cleanedFirst = first
    .replace(/^#{1,4}\s*/, "")
    .replace(/^\*{1,2}|\*{1,2}$/g, "")
    .trim();

  for (const title of titles) {
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`^${escaped}\\s*[:\\-–—]?\\s*$`, "i").test(cleanedFirst)) {
      return lines.slice(1).join("\n").trim();
    }
    const inlineMatch = cleanedFirst.match(
      new RegExp(`^${escaped}\\s*[:\\-–—]\\s+(.+)$`, "i")
    );
    if (inlineMatch?.[1]) {
      return [inlineMatch[1], ...lines.slice(1)].join("\n").trim();
    }
  }

  return normalized;
}

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function renderNumberedContent(text: string): ReactNode {
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx <= 65 && !text.startsWith("**")) {
    const heading = text.slice(0, colonIdx + 1);
    const body = text.slice(colonIdx + 1).trim();
    return (
      <>
        <strong className="font-semibold text-slate-900">{heading}</strong>
        {body ? <> {renderInlineBold(body)}</> : null}
      </>
    );
  }
  if (!text.includes("**") && text.length <= 72 && !text.endsWith(".")) {
    return <strong className="font-semibold text-slate-900">{text}</strong>;
  }
  return renderInlineBold(text);
}

/**
 * Renders student problem/solution prose with stripped redundant headings, paragraphs, bullets, and numbered lists.
 */
function NarrativeContent({
  text,
  redundantTitles,
}: {
  text: string;
  redundantTitles: string[];
}) {
  const cleaned = stripRedundantHeading(text, redundantTitles);
  if (!cleaned) {
    return <p className="text-sm text-slate-500">Belum diisi.</p>;
  }

  const lines = cleaned.split("\n");
  const blocks: Array<
    | { kind: "p"; text: string }
    | { kind: "ul"; items: string[] }
    | { kind: "ol"; items: Array<{ num: string; text: string }> }
  > = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch?.[1]) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") {
        last.items.push(bulletMatch[1]);
      } else {
        blocks.push({ kind: "ul", items: [bulletMatch[1]] });
      }
      continue;
    }

    const numberedMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (numberedMatch?.[1] && numberedMatch[2]) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ol") {
        last.items.push({ num: numberedMatch[1], text: numberedMatch[2] });
      } else {
        blocks.push({
          kind: "ol",
          items: [{ num: numberedMatch[1], text: numberedMatch[2] }],
        });
      }
      continue;
    }

    const headingLine = line.replace(/^#{1,4}\s+/, "**") + (line.startsWith("#") ? "**" : "");
    blocks.push({ kind: "p", text: line.startsWith("#") ? headingLine : line });
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700">
      {blocks.map((block, index) => {
        if (block.kind === "ul") {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5">
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInlineBold(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.kind === "ol") {
          return (
            <ol key={index} className="space-y-2">
              {block.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-slate-100 px-1 font-mono text-xs font-bold text-[#0A1E47]">
                    {item.num}.
                  </span>
                  <span className="min-w-0">{renderNumberedContent(item.text)}</span>
                </li>
              ))}
            </ol>
          );
        }
        return <p key={index}>{renderInlineBold(block.text)}</p>;
      })}
    </div>
  );
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const project = await prisma.project.findUnique({
    where: { slug },
    include: {
      prodi: true,
      academicYear: true,
      supervisor: { select: { id: true, name: true, identifier: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, identifier: true } },
        },
        orderBy: { id: "asc" },
      },
      parentProject: {
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          academicYear: { select: { kode: true } },
        },
      },
      childProjects: {
        where: { status: ProjectStatus.PUBLISHED },
        select: {
          id: true,
          slug: true,
          title: true,
          academicYear: { select: { kode: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  const isOwnerOrCurator =
    currentUser &&
    (currentUser.role === "ADMIN_LPM" ||
      currentUser.id === project.supervisorId ||
      project.members.some((m) => m.userId === currentUser.id));

  if (project.status !== ProjectStatus.PUBLISHED && !isOwnerOrCurator) {
    notFound();
  }

  const embeddedVideo = toEmbedVideoUrl(project.demoVideoUrl);
  const techStack = parseTechStack(project.techStack);
  const safeLiveUrl = isSafeHttpUrl(project.liveAppUrl);
  const safeRepoUrl = isSafeHttpUrl(project.repoUrl);
  const safeVideoFallbackUrl = isSafeHttpUrl(project.demoVideoUrl);
  const hasVisibleParent = Boolean(
    project.parentProject && project.parentProject.status === ProjectStatus.PUBLISHED
  );
  const showEstafetCard =
    hasVisibleParent ||
    project.childProjects.length > 0 ||
    project.isOpenForEstafet;

  return (
    <main id="main-content" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Galeri Karya</span>
        </Link>

        {project.status !== ProjectStatus.PUBLISHED && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
            Pratinjau Internal: Status saat ini{" "}
            {PROJECT_STATUS_LABELS[project.status]}
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <header className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              {project.status === ProjectStatus.PUBLISHED && (
                <span
                  translate="no"
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900"
                >
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>Verified by STMIK TIME</span>
                </span>
              )}
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                {PROJECT_TYPE_LABELS[project.type]}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                {project.category}
              </span>
              {project.isOpenForEstafet && (
                <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900">
                  <GitFork className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                  <span>Terbuka untuk Estafet v2.0</span>
                </span>
              )}
            </div>

            <AnimatedTitle
              as="h1"
              text={project.title}
              className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            />
            <p className="mt-3 text-base leading-relaxed text-slate-700">
              {project.tagline}
            </p>
          </header>

          <section
            aria-labelledby="video-demo-heading"
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className="border-b border-slate-200 px-6 py-4">
              <AnimatedTitle
                as="h2"
                id="video-demo-heading"
                text="Video Demo Aplikasi"
                className="text-base font-bold text-slate-900"
              />
            </div>

            {embeddedVideo ? (
              <div className="aspect-video w-full bg-slate-950">
                <iframe
                  src={embeddedVideo.embedUrl}
                  title={`Video demo ${project.title}`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            ) : (
              <div className="p-6">
                <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
                  <img
                    src={project.thumbnailUrl}
                    alt={`Thumbnail ${project.title}`}
                    width={800}
                    height={450}
                    className="h-full w-full object-cover opacity-80"
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
                  <span className="inline-flex items-center gap-2">
                    <VideoOff className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Tautan video tidak mendukung pemutaran iframe langsung.</span>
                  </span>
                  {safeVideoFallbackUrl && (
                    <a
                      href={safeVideoFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline"
                    >
                      <span>Buka Video Demo</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="space-y-6">
            <MotionCard className="rounded-xl border border-slate-200 bg-white p-6">
              <AnimatedTitle
                as="h2"
                text="Rumusan Masalah"
                className="text-lg font-bold text-slate-900"
              />
              <div className="mt-3">
                <NarrativeContent
                  text={project.problemStatement}
                  redundantTitles={["Rumusan Masalah"]}
                />
              </div>
            </MotionCard>

            <MotionCard
              delay={0.07}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <AnimatedTitle
                as="h2"
                text="Solusi & Implementasi"
                className="text-lg font-bold text-slate-900"
              />
              <div className="mt-3">
                <NarrativeContent
                  text={project.solutionDescription}
                  redundantTitles={[
                    "Solusi & Implementasi",
                    "Solusi dan Implementasi",
                    "Deskripsi Solusi",
                  ]}
                />
              </div>
            </MotionCard>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4 lg:sticky lg:top-6 lg:self-start">
          <MotionCard
            as="section"
            className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0A1E47] bg-white p-6"
          >
            <div className="flex items-center gap-2.5">
              <img
                src="/images/stmik-time-logo.png"
                alt="Logo STMIK TIME Medan"
                width={32}
                height={29}
                className="h-7 w-8 shrink-0 object-contain"
              />
              <h2 className="text-base font-bold text-[#0A1E47]">
                Validasi Akademik
              </h2>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-600">Dosen Pembimbing</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {project.supervisor.name}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-600">Program Studi</dt>
                <dd className="text-right font-medium text-slate-900">
                  {project.prodi.nama} ({project.prodi.kode})
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-600">Tahun Akademik</dt>
                <dd className="text-right font-medium text-slate-900">
                  {project.academicYear.kode}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex items-center gap-1.5 text-slate-600">
                  <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Tanggal Verifikasi</span>
                </dt>
                <dd className="text-right font-medium text-slate-900">
                  {formatIndonesianDate(project.verifiedAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
              <CopyPermalinkButton slug={project.slug} />

              {safeLiveUrl && (
                <a
                  href={safeLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0E4DA4] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80]"
                >
                  <span>Buka Aplikasi (Live)</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}

              {safeRepoUrl && (
                <a
                  href={safeRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                >
                  <span>Repositori Kode</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </MotionCard>

          <MotionCard
            as="section"
            delay={0.05}
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="h-4 w-4 text-slate-700" aria-hidden="true" />
              <span>Tim Pengembang</span>
            </h2>

            {project.members.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                Belum ada anggota tim yang tercatat.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {project.members.map((member) => (
                  <li key={member.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/talenta/${encodeURIComponent(member.user.identifier)}`}
                      className="group/link inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-slate-900 transition-colors hover:text-[#0E4DA4]"
                    >
                      <span className="underline-offset-2 group-hover/link:underline">
                        {member.user.name}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 group-hover/link:text-[#0E4DA4]"
                        aria-hidden="true"
                      />
                    </Link>
                    <p className="text-xs text-slate-600">
                      <span translate="no" className="font-mono">
                        NIM {member.user.identifier}
                      </span>{" "}
                      • {member.roleInTeam}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </MotionCard>

          <MotionCard
            as="section"
            delay={0.08}
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <GraduationCap className="h-4 w-4 text-slate-700" aria-hidden="true" />
              <span>Tech Stack</span>
            </h2>
            {techStack.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">Tidak dicantumkan.</p>
            ) : (
              <ul translate="no" className="mt-4 flex flex-wrap gap-2">
                {techStack.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            )}
          </MotionCard>

          {showEstafetCard && (
            <MotionCard
              as="section"
              delay={0.1}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <GitBranch className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Silsilah Estafet Proyek</span>
              </h2>

              <div className="mt-4 space-y-4 text-sm">
                {hasVisibleParent && project.parentProject && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Melanjutkan Proyek Induk (v1)
                    </p>
                    <Link
                      href={`/showcase/${project.parentProject.slug}`}
                      className="mt-1 inline-flex min-h-[44px] items-center font-semibold text-[#0E4DA4] hover:underline"
                    >
                      {project.parentProject.title} (
                      {project.parentProject.academicYear.kode})
                    </Link>
                  </div>
                )}

                {project.childProjects.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Proyek Lanjutan (v2.0+)
                    </p>
                    <ul className="mt-2 space-y-2">
                      {project.childProjects.map((child) => (
                        <li
                          key={child.id}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                        >
                          <Link
                            href={`/showcase/${child.slug}`}
                            className="inline-flex min-h-[44px] items-center font-semibold text-[#0E4DA4] hover:underline"
                          >
                            {child.title} ({child.academicYear.kode})
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {project.isOpenForEstafet && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <p className="font-semibold text-blue-950">
                      Terbuka untuk Estafet Proyek
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-blue-900">
                      Mahasiswa dapat mengajukan pengembangan lanjutan (v2.0) yang
                      terhubung langsung ke karya ini.
                    </p>
                    <Link
                      href={`/dashboard/mahasiswa/ajukan?parentId=${project.id}`}
                      className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0E4DA4] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A3B80]"
                    >
                      Ajukan Estafet v2.0
                    </Link>
                  </div>
                )}
              </div>
            </MotionCard>
          )}
        </aside>
      </div>
    </main>
  );
}
