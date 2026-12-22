import {
  getAdminProdiList,
  getAdminProjects,
  getAdminYearList,
} from "@/lib/admin-data";
import { prisma } from "@/lib/prisma";
import { AdminOverviewClient } from "@/components/admin/AdminOverviewClient";

export default async function AdminOverviewPage() {
  const [prodiList, yearList, projects, totalUsers] = await Promise.all([
    getAdminProdiList(),
    getAdminYearList(),
    getAdminProjects(),
    prisma.user.count(),
  ]);

  return (
    <AdminOverviewClient
      prodiList={prodiList}
      yearList={yearList}
      projects={projects}
      totalUsers={totalUsers}
    />
  );
}
