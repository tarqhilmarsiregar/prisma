import { getAdminProdiList } from "@/lib/admin-data";
import { AdminProdiClient } from "@/components/admin/AdminProdiClient";

export default async function AdminProdiPage() {
  const prodiList = await getAdminProdiList();
  return <AdminProdiClient initialProdi={prodiList} />;
}
