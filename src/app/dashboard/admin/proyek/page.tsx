import {
  getAdminProdiList,
  getAdminProjects,
  getAdminYearList,
} from "@/lib/admin-data";
import { AdminProjectsClient } from "@/components/admin/AdminProjectsClient";

export default async function AdminProjectsPage() {
  const [projects, prodiList, yearList] = await Promise.all([
    getAdminProjects(),
    getAdminProdiList(),
    getAdminYearList(),
  ]);

  return (
    <AdminProjectsClient
      initialProjects={projects}
      prodiList={prodiList}
      yearList={yearList}
    />
  );
}
