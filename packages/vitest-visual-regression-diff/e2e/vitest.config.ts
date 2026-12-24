import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { visualRegression } from '../src/index.js';
import { smokeCommands } from './commands.js';

/** Smoke test in Vitest browser mode against a locally installed Chromium: `pnpm test:smoke`. */
export default defineConfig({
  root: import.meta.dirname,
  plugins: [visualRegression({ maxDiffThreshold: 0.001 })],
  test: {
    include: ['*.test.ts'],
    retry: 1,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      viewport: { width: 640, height: 400 },
      screenshotFailures: false,
      commands: smokeCommands,
    },
  },
});
