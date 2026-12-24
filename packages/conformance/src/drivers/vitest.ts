import fs from 'node:fs';
import path from 'node:path';
import { fixtureHtml } from '../server.js';
import { createWorkspace, SHOT_TITLE } from '../workspace.js';
import type { Driver } from '../types.js';
import { runAndObserve } from './run.js';

const CONFIG = `import { playwright } from '@vitest/browser-playwright';
import { visualRegression } from '@pixsame/vitest-visual-regression-diff';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [visualRegression()],
  test: {
    include: ['conformance.test.mjs'],
    retry: 0,
    reporters: ['default'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      viewport: { width: 640, height: 400 },
      screenshotFailures: false,
    },
  },
});
`;

export const vitestDriver: Driver = {
  name: 'vitest',
  async create(baseUrl) {
    const ws = createWorkspace('vitest', baseUrl);
    fs.writeFileSync(path.join(ws.dir, 'vitest.config.mjs'), CONFIG);
    return ws;
  },
  async run(ws, { fixture, options, imagesPath, capture }) {
    const matchOptions = { title: SHOT_TITLE, ...options, imagesPath };
    // A browser-mode test runs inside the page it screenshots and cannot
    // navigate away from it, so the fixture's markup is rendered into that
    // page. Without a target `matchImage` captures `<body>`, the whole of it:
    // there is no separate viewport capture, so `fullPage` and `viewport` are
    // the same screenshot here.
    const target =
      capture === 'element' ? "document.querySelector('main')" : 'undefined';
    fs.writeFileSync(
      path.join(ws.dir, 'conformance.test.mjs'),
      `import { test } from 'vitest';
import { matchImage } from '@pixsame/vitest-visual-regression-diff/browser';

test('shot', async () => {
  const fixture = new DOMParser().parseFromString(${JSON.stringify(fixtureHtml(fixture))}, 'text/html');
  document.head.append(...fixture.head.querySelectorAll('style'));
  document.body.replaceChildren(...fixture.body.childNodes);
  await matchImage(${target}, ${JSON.stringify(matchOptions)});
});
`,
    );
    return runAndObserve(
      ws,
      ['vitest', 'run', '--config', path.join(ws.dir, 'vitest.config.mjs')],
      {},
      `${process.platform}-chromium`,
    );
  },
};
