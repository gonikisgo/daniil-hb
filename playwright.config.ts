import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173/daniil-hb/";
export default defineConfig({
  testDir: "tests",
  use: { ...devices["iPhone 13"], browserName: "webkit", baseURL },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 4173 --strictPort",
    url: baseURL,
  },
});
