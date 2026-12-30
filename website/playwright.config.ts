import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const base = process.env.VITE_BASE || '/';
// CI installs Chromium. Locally the tests use the Chrome that is already there.
const channel = process.env.CI ? undefined : 'chrome';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${port}${base}`, channel },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 }, channel },
    },
  ],
  webServer: {
    command: 'node build/serve.mjs',
    env: { VITE_BASE: base, PORT: String(port) },
    url: `http://127.0.0.1:${port}${base}`,
    reuseExistingServer: false,
  },
});
