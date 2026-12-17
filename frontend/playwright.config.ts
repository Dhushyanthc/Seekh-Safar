import { defineConfig } from '@playwright/test';

const PORT = 5179;

/**
 * e2e runs the app in offline demo mode (no backend): seed stories, keyword matcher, phrase chips.
 * The page clock is driven by the tests, so a 3-minute coach run takes seconds.
 * Locally, PW_CHANNEL=msedge (or chrome) uses an installed browser instead of Playwright's Chromium.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_BASE_URL: '', VITE_LESSON_VIDEO_URL: '' },
  },
  projects: [
    { name: 'phone-390', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'phone-412', use: { viewport: { width: 412, height: 915 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1400, height: 950 } } },
  ],
});
