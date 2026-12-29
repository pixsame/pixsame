import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: 'test-results',
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'report' }]],
  use: {
    browserName: 'chromium',
    viewport: { width: 800, height: 480 },
    visualRegression: { maxDiffThreshold: 0.001 },
  },
});
