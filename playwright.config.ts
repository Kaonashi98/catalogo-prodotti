import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4317';
export default defineConfig({
  testDir: './e2e',
  use: { baseURL, channel: process.env['BROWSER_CHANNEL'] || 'chromium' },
  webServer: {
    command: 'npm start -- --host 127.0.0.1 --port 4317',
    url: baseURL,
    reuseExistingServer: !process.env['CI'],
    timeout: 120000,
  },
});
