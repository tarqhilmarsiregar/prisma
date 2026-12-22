import { getAdminYearList } from "@/lib/admin-data";
import { AdminYearsClient } from "@/components/admin/AdminYearsClient";

export default async function AdminYearsPage() {
  const yearList = await getAdminYearList();
  return <AdminYearsClient initialYears={yearList} />;
}
