import type { ProjectStatus, ProjectType } from "@prisma/client";

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  SKRIPSI: "Skripsi",
  PROYEK_MATKUL: "Proyek Mata Kuliah",
  MAGANG: "Magang",
  KOMPETISI: "Kompetisi",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  DRAFT: "Draf",
  PENDING_REVIEW: "Menunggu Review",
  REVISION_NEEDED: "Perlu Revisi",
  PUBLISHED: "Terpublikasi",
  ARCHIVED: "Diarsipkan",
};

export const CURATED_CATEGORIES = [
  "AI & Computer Vision",
  "Web Development",
  "Mobile App",
  "Data Science & Analytics",
  "IoT & Embedded",
  "Cybersecurity",
  "UI/UX Design",
  "Game & Interactive",
] as const;

export function formatIndonesianDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}
