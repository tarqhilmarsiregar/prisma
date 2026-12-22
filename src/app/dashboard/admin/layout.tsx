import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardPathForRole } from "@/lib/session";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin");
  }
  if (user.role !== Role.ADMIN_LPM) {
    redirect(getDashboardPathForRole(user.role));
  }

  return (
    <AdminShell
      user={{
        id: user.id,
        identifier: user.identifier,
      }}
    >
      {children}
    </AdminShell>
  );
}
