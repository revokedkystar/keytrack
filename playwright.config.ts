import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

loadEnv({ path: [".env.local", ".env"], quiet: true });

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

/** The widths CLAUDE.md asks every UI change to be checked at. */
const WIDTHS = [375, 768, 1280] as const;
const SCHEMES = ["dark", "light"] as const;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
  },
  projects: [
    ...WIDTHS.flatMap((width) =>
      SCHEMES.map((colorScheme) => ({
        name: `${width}-${colorScheme}`,
        testMatch: /\.spec\.ts/,
        use: {
          ...devices["Desktop Chrome"],
          viewport: { width, height: width < 768 ? 812 : 900 },
          hasTouch: width < 768,
          colorScheme,
        },
      })),
    ),
  ],
  webServer: {
    // CI runs the production build; locally the dev server is reused when it is already up.
    command: process.env.CI ? "pnpm start" : "pnpm dev",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
