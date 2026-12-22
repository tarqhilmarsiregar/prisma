import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 45_000,
  use: {
    baseURL: "http://127.0.0.1:3019",
    channel: "chrome",
    headless: true,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      use: { viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: "node ./node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3019",
    url: "http://127.0.0.1:3019/",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
