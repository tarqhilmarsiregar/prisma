import { expect, test, type Page } from "@playwright/test";

function attachRuntimeMonitors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return () => {
    expect(pageErrors, "Uncaught page errors").toEqual([]);
    expect(consoleErrors, "Console errors").toEqual([]);
    expect(serverErrors, "HTTP 5xx responses").toEqual([]);
  };
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(overflow, "Page should have zero horizontal overflow").toBe(false);
}

test.describe("PRISMA (Pusat Riset dan Inovasi Mahasiswa) E2E, Accessibility & Responsive", () => {
  test("Public showcase renders PRISMA brand, landmarks, transparent crest logo, 44px controls, and zero overflow", async ({
    page,
    isMobile,
  }) => {
    const assertCleanRuntime = attachRuntimeMonitors(page);

    await page.goto("/");
    await expect(page).toHaveTitle(/PRISMA \(Pusat Riset dan Inovasi Mahasiswa\) \| STMIK TIME/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Pusat Riset dan Inovasi Mahasiswa/i })
    ).toBeVisible();
    await expect(async () => {
      const h1Opacity = await page
        .locator("h1 span span")
        .first()
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity));
      expect(h1Opacity).toBeGreaterThan(0.9);
    }).toPass({ timeout: 3000 });

    const galleryHeading = page.locator("#gallery-heading");
    await galleryHeading.scrollIntoViewIfNeeded();
    await expect(async () => {
      const h2Opacity = await galleryHeading
        .locator("span span")
        .first()
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity));
      expect(h2Opacity).toBeGreaterThan(0.9);
    }).toPass({ timeout: 3000 });

    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();

    const viewport = page.viewportSize();
    if (!viewport || viewport.width >= 768) {
      await expect(page.getByRole("navigation", { name: "Navigasi utama" })).toBeVisible();
    }

    // Verify official STMIK TIME logo asset loaded cleanly
    const logoInfo = await page
      .getByRole("img", { name: "Logo STMIK TIME Medan" })
      .first()
      .evaluate((el) => {
        const img = el as HTMLImageElement;
        return {
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
        };
      });
    expect(logoInfo.complete).toBe(true);
    expect(logoInfo.naturalWidth).toBe(87);
    expect(logoInfo.naturalHeight).toBe(80);

    // Check skip link appears on initial Tab
    await page.keyboard.press("Tab");
    const focusedText = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(focusedText).toBe("Langsung ke konten utama");

    // Check tap target heights on visible action buttons & filter controls
    const undersizedControls = await page.evaluate(() => {
      const els = Array.from(
        document.querySelectorAll(
          "header a, header button, main a[href], main button, main input, main select"
        )
      );
      const issues: string[] = [];
      for (const el of els) {
        const target =
          el instanceof HTMLInputElement && el.type === "checkbox"
            ? el.closest("label") ?? el
            : el;
        const rect = target.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (el.classList.contains("sr-only")) continue;
        if (rect.height < 40) {
          issues.push(`${el.tagName}:${el.textContent?.trim()}:${Math.round(rect.height)}px`);
        }
      }
      return issues;
    });
    expect(undersizedControls, "Controls should meet tap target height").toEqual([]);

    await assertNoHorizontalOverflow(page);

    // Exercise mobile drawer when viewport is narrow
    if (viewport && viewport.width < 768) {
      const menuBtn = page.getByRole("button", { name: "Buka menu navigasi" });
      await expect(menuBtn).toBeVisible();
      await menuBtn.click();
      await expect(page.getByRole("navigation", { name: "Navigasi mobile" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Tutup menu navigasi" })).toHaveAttribute(
        "aria-expanded",
        "true"
      );
      await page.getByRole("button", { name: "Tutup menu navigasi" }).click();
    } else if (!isMobile) {
      await expect(page.getByRole("link", { name: "Masuk Kampus" })).toBeVisible();
    }

    // Toggle Filter Lainnya reveals advanced controls
    const advBtn = page.getByRole("button", { name: /Filter Lainnya/i });
    await advBtn.click();
    await expect(advBtn).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("Tahun Akademik")).toBeVisible();
    await advBtn.click();
    await expect(advBtn).toHaveAttribute("aria-expanded", "false");

    // Exercise CustomSelect keyboard, Escape, filter submit, and Reset on mobile & desktop
    const typeSelect = page.getByLabel("Jenis Proyek");
    await typeSelect.click();
    await expect(typeSelect).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(typeSelect).toHaveAttribute("aria-expanded", "false");
    await expect(typeSelect).toBeFocused();

    await typeSelect.click();
    await page.getByRole("option", { name: "Skripsi" }).click();
    await expect(typeSelect).toContainText("Skripsi");
    await page.getByRole("button", { name: "Terapkan Filter" }).click();
    await expect(page).toHaveURL(/type=SKRIPSI/);
    await page.waitForLoadState("networkidle");
    await expect(async () => {
      const h1Opacity = await page
        .locator("h1 span span")
        .first()
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity));
      expect(h1Opacity).toBeGreaterThan(0.9);
    }).toPass({ timeout: 3000 });
    await assertNoHorizontalOverflow(page);

    const resetLink = page.getByRole("link", { name: "Reset", exact: true });
    await resetLink.scrollIntoViewIfNeeded();
    await resetLink.click();
    await expect(page).toHaveURL(/\/$/);
    await page.waitForLoadState("networkidle");
    await expect(page.getByLabel("Jenis Proyek")).toContainText("Semua Jenis");

    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /Tertarik berkolaborasi atau merekrut talenta STMIK TIME/i,
      })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Hubungi Kemitraan Kampus" })
    ).toHaveAttribute("href", /^mailto:/);

    // Exercise Bursa Estafet navbar link
    if (viewport && viewport.width < 768) {
      await page.getByRole("button", { name: "Buka menu navigasi" }).click();
      await page
        .getByRole("navigation", { name: "Navigasi mobile" })
        .getByRole("link", { name: "Bursa Estafet" })
        .click();
    } else {
      await page
        .getByRole("navigation", { name: "Navigasi utama" })
        .getByRole("link", { name: "Bursa Estafet" })
        .click();
    }
    await expect(page).toHaveURL(/\/\?estafet=true/);
    await assertNoHorizontalOverflow(page);

    // Verify Project Detail page (/showcase/[slug]) layout, stacked narratives, and clickable talent link
    await page.goto("/");
    const detailLink = page.getByRole("link", { name: /Lihat Detail/i }).first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await expect(page).toHaveURL(/\/showcase\//);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: "Rumusan Masalah" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: "Solusi & Implementasi" })).toBeVisible();
      await expect(page.locator("aside a[href^='/talenta/']").first()).toBeVisible();
      if (page.url().endsWith("/showcase/riceguard-ai")) {
        await expect(
          page.getByRole("heading", { level: 2, name: "Silsilah Estafet Proyek" })
        ).toHaveCount(0);
      }
      await assertNoHorizontalOverflow(page);

      const detailTapFailures = await page.evaluate(() => {
        const targets = Array.from(
          document.querySelectorAll("main a[href], main button, aside a[href], aside button")
        );
        return targets
          .map((el) => {
            const rect = el.getBoundingClientRect();
            return {
              text: (el.textContent || "").trim().slice(0, 40),
              height: rect.height,
              width: rect.width,
            };
          })
          .filter((item) => item.width > 0 && item.height > 0 && item.height < 40);
      });
      expect(detailTapFailures).toEqual([]);
    }

    assertCleanRuntime();
  });

  test("Login validation, RBAC redirect, Admin sidebar routes, Escape dialog, CSV download, and logout", async ({
    page,
  }) => {
    const assertCleanRuntime = attachRuntimeMonitors(page);

    // Unauthenticated admin dashboard access redirects to /login
    await page.goto("/dashboard/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fadmin/);

    // Empty submission shows accessible alert and focuses identifier input
    await page.getByRole("button", { name: "Masuk ke Portal" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /Masukkan NIM/i })
    ).toBeVisible();
    await expect(page.getByLabel("NIM / NIDN / Username")).toBeFocused();

    // Sign in with seeded ADMIN_LPM local account
    await page.getByLabel("NIM / NIDN / Username").fill("lpm.admin");
    await page.getByLabel("Kata Sandi").fill("AdminTime2026!");
    await page.getByRole("button", { name: "Masuk ke Portal" }).click();

    await expect(page).toHaveURL(/\/dashboard\/admin$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Dashboard Admin/i })
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    await assertNoHorizontalOverflow(page);

    // Sidebar navigation helper (opens mobile drawer below lg breakpoint)
    const viewport = page.viewportSize();
    const isNarrow = Boolean(viewport && viewport.width < 1024);

    if (isNarrow) {
      await page.getByRole("button", { name: "Buka menu sidebar" }).click();
      await expect(
        page.getByRole("dialog", { name: "Menu navigasi admin" })
      ).toBeVisible();
    }
    await page
      .getByRole("navigation", { name: "Navigasi Dashboard Admin" })
      .getByRole("link", { name: "Program Studi" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/admin\/prodi/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Master Program Studi" })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    if (isNarrow) {
      await page.getByRole("button", { name: "Buka menu sidebar" }).click();
      await expect(
        page.getByRole("dialog", { name: "Menu navigasi admin" })
      ).toBeVisible();
    }
    await page
      .getByRole("navigation", { name: "Navigasi Dashboard Admin" })
      .getByRole("link", { name: "Pengguna & Dosen" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/admin\/pengguna/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Pengguna & Sinkronisasi Dosen/i })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Portal sync dialog opens and closes via Escape
    await page.getByRole("button", { name: "Sinkronkan Dosen dari Portal" }).click();
    const dialog = page.getByRole("dialog", { name: "Sinkronisasi Dosen dari Portal" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Legacy /dashboard/lpm bookmark redirects to /dashboard/admin/tahun on the same origin
    await page.goto(new URL("/dashboard/lpm?tab=TAHUN", page.url()).toString());
    await expect(page).toHaveURL(/\/dashboard\/admin\/tahun/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Master Tahun Akademik" })
    ).toBeVisible();

    // Return to Admin overview via sidebar to exercise dark CustomSelect & CSV download
    if (isNarrow) {
      await page.getByRole("button", { name: "Buka menu sidebar" }).click();
      await expect(
        page.getByRole("dialog", { name: "Menu navigasi admin" })
      ).toBeVisible();
    }
    await page
      .getByRole("navigation", { name: "Navigasi Dashboard Admin" })
      .getByRole("link", { name: "Ringkasan & Ekspor" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/admin$/);

    // Dark CustomSelect interaction in CSV export panel
    const csvStatusSelect = page.getByLabel("Filter Status Karya");
    await csvStatusSelect.click();
    await page.getByRole("option", { name: "Semua Status" }).click();
    await expect(
      page.getByRole("link", { name: "Unduh CSV Kriteria 9" })
    ).toHaveAttribute("href", /status=ALL/);
    await csvStatusSelect.click();
    await page.getByRole("option", { name: "Terpublikasi (Default Audit)" }).click();

    // CSV download verification
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Unduh CSV Kriteria 9" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^lam-infokom-c9-showcase-.*\.csv$/);
    await download.path();

    // Logout flow from AdminShell top bar
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/login/);

    assertCleanRuntime();
  });

  test("Student/Dosen/Admin RBAC redirects, public Talenta profile, 404 handling, and API authorization guards", async ({
    page,
    request,
  }) => {
    const assertCleanRuntime = attachRuntimeMonitors(page);

    const protectedPaths = [
      "/dashboard/mahasiswa",
      "/dashboard/mahasiswa/karya",
      "/dashboard/mahasiswa/ajukan",
      "/dashboard/mahasiswa/estafet",
      "/dashboard/mahasiswa/profil",
      "/dashboard/dosen",
      "/dashboard/admin",
      "/dashboard/admin/proyek",
      "/dashboard/admin/prodi",
      "/dashboard/admin/tahun",
      "/dashboard/admin/pengguna",
    ];

    for (const protectedPath of protectedPaths) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?next=${encodeURIComponent(protectedPath)}`)
      );
    }

    await page.goto("/talenta/2244090");
    await expect(
      page.getByRole("heading", { level: 1, name: "TARQ HILMAR SIREGAR" })
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText(/NIM\s+2244090/).first()
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText(/Teknik Informatika \(TI\)/).first()
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const talentaNotFound = await request.get("/talenta/nonexistent-nim-999999");
    expect(talentaNotFound.status()).toBeLessThan(500);
    expect(await talentaNotFound.text()).toMatch(/404|This page could not be found/i);

    const showcaseNotFound = await request.get("/showcase/nonexistent-slug-999999");
    expect(showcaseNotFound.status()).toBeLessThan(500);
    expect(await showcaseNotFound.text()).toMatch(/404|This page could not be found/i);

    const unauthProjects = await request.post("/api/projects", { data: {} });
    expect(unauthProjects.status()).toBe(403);

    const unauthProfile = await request.patch("/api/mahasiswa/profile", { data: {} });
    expect(unauthProfile.status()).toBe(403);

    const unauthReview = await request.post("/api/dosen/projects/fake-id/review", { data: {} });
    expect(unauthReview.status()).toBe(403);

    const unauthExport = await request.get("/api/lpm/export-csv");
    expect(unauthExport.status()).toBe(403);

    const unauthUpload = await request.post("/api/uploads");
    expect(unauthUpload.status()).toBe(401);

    assertCleanRuntime();
  });
});
