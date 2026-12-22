import { redirect } from "next/navigation";

const TAB_TO_ROUTE: Record<string, string> = {
  PROYEK: "/dashboard/admin/proyek",
  PRODI: "/dashboard/admin/prodi",
  TAHUN: "/dashboard/admin/tahun",
  PENGGUNA: "/dashboard/admin/pengguna",
};

export default async function LegacyLpmRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const target =
    params.tab && TAB_TO_ROUTE[params.tab]
      ? TAB_TO_ROUTE[params.tab]
      : "/dashboard/admin";
  redirect(target);
}
