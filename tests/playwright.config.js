// Playwright configuration — run from this folder:  npm test
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './specs',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'chromium',
    trace: 'off'
  },
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:4173/',
    reuseExistingServer: true
  }
});
