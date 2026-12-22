import { NextResponse } from "next/server";
import { AuthSource, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createUserSchema = z.object({
  identifier: z.string().trim().min(3, "NIM / NIDN / Username minimal 3 karakter.").max(64),
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120),
  email: z.string().trim().email("Format email tidak valid.").optional().or(z.literal("")),
  role: z.nativeEnum(Role),
  authSource: z.nativeEnum(AuthSource).default(AuthSource.LOCAL),
  password: z.string().optional(),
  prodiId: z.string().trim().optional().nullable(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN_LPM) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.authSource === AuthSource.LOCAL && (!data.password || data.password.length < 8)) {
      return NextResponse.json(
        { error: "Akun LOCAL wajib memiliki kata sandi minimal 8 karakter." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { identifier: data.identifier },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Identifier ${data.identifier} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const emailValue = data.email && data.email.length > 0 ? data.email : null;
    if (emailValue) {
      const emailTaken = await prisma.user.findUnique({ where: { email: emailValue } });
      if (emailTaken) {
        return NextResponse.json(
          { error: `Email ${emailValue} sudah digunakan akun lain.` },
          { status: 409 }
        );
      }
    }

    const passwordHash =
      data.authSource === AuthSource.LOCAL && data.password
        ? await bcrypt.hash(data.password, 10)
        : null;

    const created = await prisma.user.create({
      data: {
        identifier: data.identifier,
        name: data.name,
        email: emailValue,
        role: data.role,
        authSource: data.authSource,
        passwordHash,
        prodiId: data.prodiId || null,
      },
      select: {
        id: true,
        identifier: true,
        name: true,
        email: true,
        role: true,
        authSource: true,
        prodiId: true,
        prodi: true,
      },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal membuat akun pengguna." }, { status: 500 });
  }
}
