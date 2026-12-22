"use client";

import { useState } from "react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import type { ProjectType } from "@prisma/client";
import { PROJECT_TYPE_LABELS } from "@/lib/labels";
import { CustomSelect } from "@/components/CustomSelect";
import { ResetHomeLink } from "@/components/ResetHomeLink";

interface FilterOption {
  id: string;
  kode: string;
  nama?: string;
}

export interface ShowcaseFilterState {
  q: string;
  prodi: string;
  category: string;
  type: string;
  year: string;
  estafet: boolean;
}

/**
 * Compact 1-row catalog discovery bar with progressive disclosure for advanced filters.
 */
export function ShowcaseFilters({
  current,
  prodiList,
  yearList,
  categories,
}: {
  current: ShowcaseFilterState;
  prodiList: FilterOption[];
  yearList: FilterOption[];
  categories: string[];
}) {
  const advancedFilterCount =
    Number(Boolean(current.category)) +
    Number(Boolean(current.year)) +
    Number(current.estafet);

  const [showAdvanced, setShowAdvanced] = useState(advancedFilterCount > 0);

  const hasActiveFilter =
    Boolean(current.q) ||
    Boolean(current.prodi) ||
    Boolean(current.type) ||
    advancedFilterCount > 0;

  const projectTypes: ProjectType[] = [
    "SKRIPSI",
    "PROYEK_MATKUL",
    "MAGANG",
    "KOMPETISI",
  ];

  return (
    <form
      key={`${current.q}|${current.prodi}|${current.category}|${current.type}|${current.year}|${current.estafet}`}
      method="GET"
      action="/"
      aria-label="Filter galeri proyek"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 sm:col-span-2 lg:col-span-5">
          <label
            htmlFor="filter-q"
            className="block text-xs font-semibold text-slate-700"
          >
            Cari Judul, Masalah, atau Tech Stack
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="filter-q"
              name="q"
              type="search"
              autoComplete="off"
              spellCheck={false}
              defaultValue={current.q}
              placeholder="Contoh: RFID, Next.js, UMKM, Python…"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
        </div>

        <div className="min-w-0 lg:col-span-2">
          <label
            htmlFor="filter-prodi"
            className="block text-xs font-semibold text-slate-700"
          >
            Program Studi
          </label>
          <CustomSelect
            id="filter-prodi"
            name="prodi"
            defaultValue={current.prodi}
            className="mt-1.5"
            options={[
              { value: "", label: "Semua Prodi" },
              ...prodiList.map((prodi) => ({
                value: prodi.kode,
                label: prodi.nama ?? prodi.kode,
              })),
            ]}
          />
        </div>

        <div className="min-w-0 lg:col-span-2">
          <label
            htmlFor="filter-type"
            className="block text-xs font-semibold text-slate-700"
          >
            Jenis Proyek
          </label>
          <CustomSelect
            id="filter-type"
            name="type"
            defaultValue={current.type}
            className="mt-1.5"
            options={[
              { value: "", label: "Semua Jenis" },
              ...projectTypes.map((typeKey) => ({
                value: typeKey,
                label: PROJECT_TYPE_LABELS[typeKey],
              })),
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-3 lg:justify-end">
          <button
            type="button"
            aria-expanded={showAdvanced}
            aria-controls="advanced-filters-panel"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              showAdvanced || advancedFilterCount > 0
                ? "border-[#0E4DA4]/40 bg-[#0E4DA4]/5 text-[#0E4DA4]"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter Lainnya</span>
            {advancedFilterCount > 0 && (
              <span className="rounded-full bg-[#0E4DA4] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                {advancedFilterCount}
              </span>
            )}
          </button>

          {hasActiveFilter && (
            <ResetHomeLink className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </ResetHomeLink>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#0A1E47] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0E4DA4] sm:flex-none"
          >
            Terapkan Filter
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div
          id="advanced-filters-panel"
          className="mt-4 grid gap-3.5 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
        >
          <div className="min-w-0 lg:col-span-4">
            <label
              htmlFor="filter-category"
              className="block text-xs font-semibold text-slate-700"
            >
              Kategori Domain
            </label>
            <CustomSelect
              id="filter-category"
              name="category"
              defaultValue={current.category}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Kategori" },
                ...categories.map((cat) => ({
                  value: cat,
                  label: cat,
                })),
              ]}
            />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <label
              htmlFor="filter-year"
              className="block text-xs font-semibold text-slate-700"
            >
              Tahun Akademik
            </label>
            <CustomSelect
              id="filter-year"
              name="year"
              defaultValue={current.year}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Tahun" },
                ...yearList.map((yr) => ({
                  value: yr.kode,
                  label: yr.kode,
                })),
              ]}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-5">
            <label
              htmlFor="filter-estafet"
              className="inline-flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 transition-colors hover:border-slate-300"
            >
              <input
                id="filter-estafet"
                name="estafet"
                type="checkbox"
                value="1"
                defaultChecked={current.estafet}
                className="h-4 w-4 rounded border-slate-300 text-[#0E4DA4]"
              />
              <span>Hanya proyek siap Estafet (v2.0)</span>
            </label>
          </div>
        </div>
      )}
    </form>
  );
}
