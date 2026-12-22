import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { MahasiswaProfilClient } from "@/components/MahasiswaProfilClient";

export default async function MahasiswaProfilPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  return (
    <MahasiswaProfilClient
      user={{
        identifier: user.identifier,
        name: user.name,
        prodiLabel: user.prodi
          ? `${user.prodi.nama} (${user.prodi.kode})`
          : "Belum terhubung ke Program Studi",
        bio: user.bio ?? "",
        linkedinUrl: user.linkedinUrl ?? "",
        githubUrl: user.githubUrl ?? "",
      }}
    />
  );
}
