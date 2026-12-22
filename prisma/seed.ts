import { PrismaClient, AuthSource, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding PRISMA (Pusat Riset dan Inovasi Mahasiswa) institutional bootstrap data...");

  await prisma.programStudi.upsert({
    where: { kode: "TI" },
    update: { nama: "Teknik Informatika" },
    create: { kode: "TI", nama: "Teknik Informatika" },
  });

  await prisma.programStudi.upsert({
    where: { kode: "SI" },
    update: { nama: "Sistem Informasi" },
    create: { kode: "SI", nama: "Sistem Informasi" },
  });

  await prisma.academicYear.upsert({
    where: { kode: "2025/2026" },
    update: { isActive: true },
    create: { kode: "2025/2026", isActive: true },
  });

  const adminHash = await bcrypt.hash("AdminTime2026!", 10);

  await prisma.user.upsert({
    where: { identifier: "lpm.admin" },
    update: {
      name: "Admin LPM STMIK TIME",
      email: "lpm@stmik-time.ac.id",
      passwordHash: adminHash,
      authSource: AuthSource.LOCAL,
      role: Role.ADMIN_LPM,
    },
    create: {
      identifier: "lpm.admin",
      name: "Admin LPM STMIK TIME",
      email: "lpm@stmik-time.ac.id",
      passwordHash: adminHash,
      authSource: AuthSource.LOCAL,
      role: Role.ADMIN_LPM,
    },
  });

  console.log("Bootstrap seed completed (no dummy projects or dummy users).");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
