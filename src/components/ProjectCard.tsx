import Link from "next/link";
import { GitFork, Play, ShieldCheck } from "lucide-react";
import type { ProjectType } from "@prisma/client";
import { PROJECT_TYPE_LABELS } from "@/lib/labels";
import { MotionCard } from "@/components/MotionCard";

export interface ShowcaseProjectCardData {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  type: ProjectType;
  category: string;
  techStack: string[];
  thumbnailUrl: string;
  demoVideoUrl?: string | null;
  isFeatured: boolean;
  isOpenForEstafet: boolean;
  prodi: { kode: string; nama: string };
  academicYear: { kode: string };
  supervisor: { name: string };
}

/**
 * Displays a verified student project card with single-row stack pills and 2-line supervisor footer.
 */
export function ProjectCard({
  project,
  priorityImage = false,
  index = 0,
}: {
  project: ShowcaseProjectCardData;
  priorityImage?: boolean;
  index?: number;
}) {
  const visibleStack = project.techStack.slice(0, 3);
  const extraCount = Math.max(0, project.techStack.length - visibleStack.length);
  const hasDemoVideo = Boolean(project.demoVideoUrl?.trim());

  return (
    <MotionCard
      hoverable
      delay={(index % 3) * 0.06}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-[border-color,box-shadow] duration-200 hover:border-slate-300 hover:shadow-md"
    >
      <Link
        href={`/showcase/${project.slug}`}
        className="relative block aspect-video w-full overflow-hidden bg-slate-900"
      >
        <img
          src={project.thumbnailUrl}
          alt={`Pratinjau visual proyek ${project.title}`}
          width={800}
          height={450}
          loading={priorityImage ? "eager" : "lazy"}
          fetchPriority={priorityImage ? "high" : "auto"}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {hasDemoVideo && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-white">
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>Video Demo</span>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            translate="no"
            className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Verified by STMIK TIME</span>
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
            {PROJECT_TYPE_LABELS[project.type]}
          </span>
          {project.isOpenForEstafet && (
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-900">
              <GitFork className="h-3 w-3 text-blue-700" aria-hidden="true" />
              <span>Siap Estafet</span>
            </span>
          )}
        </div>

        <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">
          <Link
            href={`/showcase/${project.slug}`}
            className="inline-flex min-h-[44px] items-center hover:text-[#0E4DA4]"
          >
            {project.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {project.tagline}
        </p>

        {visibleStack.length > 0 && (
          <ul
            aria-label="Tech stack"
            translate="no"
            className="mt-4 flex flex-nowrap items-center gap-1.5 overflow-hidden"
          >
            {visibleStack.map((tech) => (
              <li
                key={tech}
                className="max-w-[115px] truncate whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800"
              >
                {tech}
              </li>
            ))}
            {extraCount > 0 && (
              <li className="shrink-0 whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700">
                +{extraCount}
              </li>
            )}
          </ul>
        )}

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs">
            <div className="min-w-0 space-y-0.5 text-slate-600">
              <p className="font-medium text-slate-800">
                {project.prodi.nama} • {project.academicYear.kode}
              </p>
              <p className="text-slate-600">
                Pembimbing: {project.supervisor.name}
              </p>
            </div>
            <Link
              href={`/showcase/${project.slug}`}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 font-semibold text-[#0E4DA4] transition-colors hover:text-[#0A1E47]"
            >
              <span>Lihat Detail</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </MotionCard>
  );
}
