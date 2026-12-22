import { getAdminProdiList, getAdminUserList } from "@/lib/admin-data";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export default async function AdminUsersPage() {
  const [users, prodiList] = await Promise.all([
    getAdminUserList(),
    getAdminProdiList(),
  ]);

  return <AdminUsersClient initialUsers={users} prodiList={prodiList} />;
}
