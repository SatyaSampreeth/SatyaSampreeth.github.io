import { defineConfig, devices } from '@playwright/test';

// The dots need WebGL. This draws it in software, so tests also run on machines without a graphics card.
const launchOptions = {
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
};
const main = [
  { name: 'computer', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions } },
  { name: 'phone', use: { ...devices['Pixel 7'], launchOptions } },
];
// The most important tests, in the engines behind Safari and Firefox. Run: npm run test:others
const others = [
  { name: 'iphone', grep: /@everywhere/, use: devices['iPhone 15'] },
  { name: 'firefox', grep: /@everywhere/, use: devices['Desktop Firefox'] },
];

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.mjs',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'node tools/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects: process.env.OTHER_BROWSERS ? others : main,
});
