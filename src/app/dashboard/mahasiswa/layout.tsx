import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import {
  fetchCampusStudentProfile,
  getCampusTokenFromCookies,
  getCurrentUser,
  resolveOrEnsureProdiId,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MahasiswaShell } from "@/components/MahasiswaShell";

export default async function MahasiswaDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login?next=/dashboard/mahasiswa");
  }
  if (current.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  let user = current;

  // Enrich missing campus student name/prodi once when campus profile lookup is available
  if ((!user.prodiId || user.name === user.identifier) && !/^\d{1,4}$/.test(user.identifier)) {
    const campusToken = await getCampusTokenFromCookies();
    const profile = await fetchCampusStudentProfile(user.identifier, campusToken);
    if (profile) {
      const resolvedProdiId =
        (await resolveOrEnsureProdiId(profile.kodeProgramStudi)) ?? user.prodiId;
        const nextName = profile.namaMahasiswa || user.name;
        if (nextName !== user.name || resolvedProdiId !== user.prodiId) {
          const refreshed = await prisma.user.update({
            where: { id: user.id },
            data: {
              name: nextName,
              ...(resolvedProdiId ? { prodiId: resolvedProdiId } : {}),
            },
            select: {
              id: true,
              identifier: true,
              name: true,
              email: true,
              bio: true,
              linkedinUrl: true,
              githubUrl: true,
              role: true,
              authSource: true,
              prodiId: true,
              prodi: { select: { id: true, kode: true, nama: true } },
            },
          });
          user = refreshed;
        }
    }
  }

  return (
    <MahasiswaShell
      user={{
        id: user.id,
        identifier: user.identifier,
        name: user.name,
        prodi: user.prodi,
      }}
    >
      {children}
    </MahasiswaShell>
  );
}
