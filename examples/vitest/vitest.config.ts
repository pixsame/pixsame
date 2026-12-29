import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { visualRegression } from '@pixsame/vitest-visual-regression-diff';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [visualRegression({ maxDiffThreshold: 0.001 })],
  define: { __V2__: JSON.stringify(process.env.DEMO_STATE === 'v2') },
  test: {
    include: ['*.test.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      viewport: { width: 800, height: 480 },
      screenshotFailures: false,
    },
  },
});
