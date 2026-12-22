import Link from "next/link";
import { redirect } from "next/navigation";
import { ProjectStatus, Role } from "@prisma/client";
import { ExternalLink, GitFork } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { PROJECT_TYPE_LABELS } from "@/lib/labels";
import { parseTechStack } from "@/lib/media";
import { prisma } from "@/lib/prisma";

export default async function BursaEstafetPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  const estafetProjects = await prisma.project.findMany({
    where: {
      status: ProjectStatus.PUBLISHED,
      isOpenForEstafet: true,
    },
    include: {
      prodi: { select: { kode: true, nama: true } },
      academicYear: { select: { kode: true } },
      supervisor: { select: { name: true } },
      _count: {
        select: {
          childProjects: { where: { status: ProjectStatus.PUBLISHED } },
        },
      },
    },
    orderBy: [{ isFeatured: "desc" }, { verifiedAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0E4DA4]">
          Pengembangan Berkelanjutan
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E47]">
          Bursa Estafet Karya (v1.0 → v2.0)
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Daftar karya terverifikasi yang dibuka oleh dosen pembimbing dan
          pembuat sebelumnya untuk dikembangkan menjadi versi lanjutan oleh
          mahasiswa berikutnya.
        </p>
      </section>

      {estafetProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">
            Belum ada proyek yang terbuka untuk estafet
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Proyek v1.0 akan tampil di sini setelah disetujui oleh dosen
            pembimbing sebagai karya terbuka estafet.
          </p>
          <div className="mt-5">
            <Link
              href="/dashboard/mahasiswa/ajukan"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0E4DA4] px-5 text-sm font-semibold text-white hover:bg-[#0A3B80]"
            >
              Ajukan Karya Baru
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {estafetProjects.map((project) => {
            const stack = parseTechStack(project.techStack);
            return (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-semibold text-blue-900">
                      <GitFork className="h-3 w-3" aria-hidden="true" />
                      <span>Terbuka Estafet</span>
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                      {project.prodi.nama} ({project.prodi.kode})
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {PROJECT_TYPE_LABELS[project.type]} • {project.academicYear.kode}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900">
                    {project.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {project.tagline}
                  </p>

                  {stack.length > 0 && (
                    <ul
                      aria-label="Tech stack"
                      translate="no"
                      className="mt-4 flex flex-wrap gap-1.5"
                    >
                      {stack.slice(0, 5).map((tech) => (
                        <li
                          key={tech}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800"
                        >
                          {tech}
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="mt-3 text-xs text-slate-600">
                    Pembimbing: <span className="font-semibold text-slate-800">{project.supervisor.name}</span>
                    {project._count.childProjects > 0 &&
                      ` • Sudah memiliki ${project._count.childProjects} proyek lanjutan`}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
                  <Link
                    href={`/showcase/${project.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Lihat Detail v1.0</span>
                  </Link>
                  <Link
                    href={`/dashboard/mahasiswa/ajukan?parentId=${project.id}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80]"
                  >
                    <GitFork className="h-4 w-4" aria-hidden="true" />
                    <span>Ajukan Pengembangan v2.0</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
