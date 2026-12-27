import {defineConfig} from '@playwright/test';

const url = 'http://127.0.0.1:' + (process.env.PORT ?? 4173);

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {baseURL: url},
  webServer: {command: 'node tests/serve.js', url, reuseExistingServer: !process.env.CI},
});
