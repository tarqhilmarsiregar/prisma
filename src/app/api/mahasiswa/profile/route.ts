import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isSafeHttpUrl } from "@/lib/media";
import { prisma } from "@/lib/prisma";

const profileSchema = z.object({
  bio: z.string().trim().max(1000, "Bio maksimal 1000 karakter.").optional().nullable(),
  linkedinUrl: z.string().trim().max(300).optional().nullable(),
  githubUrl: z.string().trim().max(300).optional().nullable(),
});

function validateSocialUrl(
  raw: string | null | undefined,
  allowedDomain: string,
  label: string
): { value: string | null; error?: string } {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return { value: null };
  }
  const safe = isSafeHttpUrl(trimmed);
  if (!safe) {
    return {
      value: null,
      error: `${label} harus berupa URL http:// atau https:// yang valid.`,
    };
  }
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (host !== allowedDomain && !host.endsWith(`.${allowedDomain}`)) {
      return {
        value: null,
        error: `${label} harus mengarah ke domain ${allowedDomain}.`,
      };
    }
    return { value: safe };
  } catch {
    return { value: null, error: `${label} tidak valid.` };
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid." },
        { status: 400 }
      );
    }

    const linkedin = validateSocialUrl(
      parsed.data.linkedinUrl,
      "linkedin.com",
      "URL LinkedIn"
    );
    if (linkedin.error) {
      return NextResponse.json({ error: linkedin.error }, { status: 400 });
    }

    const github = validateSocialUrl(
      parsed.data.githubUrl,
      "github.com",
      "URL GitHub"
    );
    if (github.error) {
      return NextResponse.json({ error: github.error }, { status: 400 });
    }

    const cleanBio = parsed.data.bio?.trim() || null;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        bio: cleanBio,
        linkedinUrl: linkedin.value,
        githubUrl: github.value,
      },
      select: {
        bio: true,
        linkedinUrl: true,
        githubUrl: true,
      },
    });

    return NextResponse.json({ profile: updated });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui profil portofolio." },
      { status: 500 }
    );
  }
}
