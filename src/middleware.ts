import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getDashboardPathForRole,
  verifySessionToken,
} from "@/lib/session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (
      pathname.startsWith("/dashboard/mahasiswa") &&
      session.role !== "MAHASISWA"
    ) {
      return NextResponse.redirect(
        new URL(getDashboardPathForRole(session.role), request.url)
      );
    }

    if (pathname.startsWith("/dashboard/dosen") && session.role !== "DOSEN") {
      return NextResponse.redirect(
        new URL(getDashboardPathForRole(session.role), request.url)
      );
    }

    if (pathname === "/dashboard/lpm" || pathname.startsWith("/dashboard/lpm/")) {
      if (session.role !== "ADMIN_LPM") {
        return NextResponse.redirect(
          new URL(getDashboardPathForRole(session.role), request.url)
        );
      }
      const tab = request.nextUrl.searchParams.get("tab") ?? "";
      const tabToRoute: Record<string, string> = {
        PROYEK: "/dashboard/admin/proyek",
        PRODI: "/dashboard/admin/prodi",
        TAHUN: "/dashboard/admin/tahun",
        PENGGUNA: "/dashboard/admin/pengguna",
      };
      return NextResponse.redirect(
        new URL(tabToRoute[tab] ?? "/dashboard/admin", request.url)
      );
    }

    if (
      pathname.startsWith("/dashboard/admin") &&
      session.role !== "ADMIN_LPM"
    ) {
      return NextResponse.redirect(
        new URL(getDashboardPathForRole(session.role), request.url)
      );
    }
  }

  if (pathname === "/login" && session) {
    return NextResponse.redirect(
      new URL(getDashboardPathForRole(session.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
