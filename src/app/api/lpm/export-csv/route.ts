import { NextResponse } from "next/server";
import { ProjectStatus, Role, type Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  formatIndonesianDate,
} from "@/lib/labels";

const VALID_STATUSES = new Set<string>([
  "DRAFT",
  "PENDING_REVIEW",
  "REVISION_NEEDED",
  "PUBLISHED",
  "ARCHIVED",
]);

function escapeCsvCell(raw: string): string {
  // Prevent CSV formula injection in spreadsheet software
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const prodiId = url.searchParams.get("prodiId")?.trim() || "";
  const academicYearId = url.searchParams.get("academicYearId")?.trim() || "";
  const statusParam = url.searchParams.get("status")?.trim() || "PUBLISHED";

  const where: Prisma.ProjectWhereInput = {};
  if (prodiId) {
    where.prodiId = prodiId;
  }
  if (academicYearId) {
    where.academicYearId = academicYearId;
  }
  if (statusParam !== "ALL") {
    where.status = VALID_STATUSES.has(statusParam)
      ? (statusParam as ProjectStatus)
      : ProjectStatus.PUBLISHED;
  }

  const projects = await prisma.project.findMany({
    where,
    include: {
      prodi: true,
      academicYear: true,
      supervisor: { select: { name: true, identifier: true } },
      members: {
        include: {
          user: { select: { name: true, identifier: true } },
        },
        orderBy: { id: "asc" },
      },
    },
    orderBy: [
      { academicYear: { kode: "desc" } },
      { prodi: { nama: "asc" } },
      { verifiedAt: "desc" },
    ],
  });

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") || url.origin;

  const headers = [
    "Tahun Akademik",
    "Program Studi",
    "Judul Proyek",
    "Jenis Proyek",
    "Kategori",
    "Status",
    "Daftar Mahasiswa (Nama & NIM)",
    "Dosen Pembimbing",
    "Tanggal Verifikasi",
    "Permalink Terverifikasi",
  ];

  const rows = projects.map((project) => {
    const memberSummary = project.members
      .map((m) => `${m.user.name} (${m.user.identifier})`)
      .join("; ");

    return [
      project.academicYear.kode,
      `${project.prodi.nama} (${project.prodi.kode})`,
      project.title,
      PROJECT_TYPE_LABELS[project.type],
      project.category,
      PROJECT_STATUS_LABELS[project.status],
      memberSummary || "-",
      `${project.supervisor.name} (${project.supervisor.identifier})`,
      formatIndonesianDate(project.verifiedAt),
      `${baseUrl}/showcase/${project.slug}`,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  // Prefix UTF-8 BOM for clean Microsoft Excel rendering of Indonesian characters
  const csvContent = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lam-infokom-c9-showcase-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
