import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 3100);
const ci = !!process.env.CI;

/**
 * Runs against the production build (`npm run build` first) on a real PostgreSQL database.
 * Every test signs up its own user, so tests never see each other's data.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    // The app counts weeks and years in Helsinki time, so the browser uses it too.
    timezoneId: 'Europe/Helsinki',
    locale: 'en-GB',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ].map((project) => ({
    ...project,
    use: {
      ...project.use,
      // Lets a machine with its own Chromium skip `playwright install`.
      launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    },
  })),
  webServer: {
    command: `npm start -- --port ${port}`,
    cwd: '..',
    url: `http://localhost:${port}`,
    reuseExistingServer: !ci,
    timeout: 120_000,
    env: {
      DATABASE_URL: process.env.E2E_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5434/courier_pay_tracker',
      SESSION_SECRET: process.env.SESSION_SECRET ?? 'e2e-only-secret-that-is-at-least-32-chars',
    },
  },
});
