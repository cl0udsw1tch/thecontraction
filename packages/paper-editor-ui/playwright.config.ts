import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "browser-tests",
  fullyParallel: true,
  workers: 4,
  reporter: "line",
  timeout: 20_000,
  expect: { timeout: 3_000 },
  use: { baseURL: "http://localhost:5120", viewport: { width: 1500, height: 950 }, actionTimeout: 4_000 },
  webServer: { command: "npm run dev", url: "http://localhost:5120", reuseExistingServer: true },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    // Draws in software in a container, and can stall for seconds after a page loads
    { name: "webkit", timeout: 60_000, expect: { timeout: 10_000 }, use: { browserName: "webkit", actionTimeout: 15_000 } },
    { name: "phone", use: { ...devices["Pixel 7"] }, grep: /@phone/ },
  ],
});
