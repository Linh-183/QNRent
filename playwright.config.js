const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,
  expect: {
    timeout: 8000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'QA_REPORT/playwright-report', open: 'never' }],
    ['json', { outputFile: 'QA_REPORT/playwright-results.json' }],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
});
