# Recording the README GIFs

The hero GIFs in `packages/*/docs/hero.gif` are recorded from the real tools: the real terminal output of the built packages, the real Playwright report and `pixsame review` page, and the real Cypress runner. Run a script again whenever the output or the UI it shows changes.

| GIF | Command | Needs |
| --- | --- | --- |
| Playwright | `node scripts/record-gifs/playwright.mjs` | `pnpm install && pnpm build`, Playwright's Chromium |
| Vitest | `node scripts/record-gifs/vitest.mjs` | the same, plus Chromium for Vitest browser mode |
| CLI | `node scripts/record-gifs/cli.mjs` | the same, plus `git` |
| Cypress | `pnpm record-demo` | the same, plus Google Chrome (see `scripts/record-batch-demo.mjs`) |

Each script writes to `packages/<package>/docs/hero.gif`. Pass a path as the first argument to write somewhere else, for example `node scripts/record-gifs/playwright.mjs /tmp/test.gif`.

## What the scripts do

`kit.mjs` renders terminal text and browser pages into frames and encodes them with `ffmpeg` (it must be on the `PATH`). It also draws the caption bar and a visible mouse pointer. The Playwright and Vitest scripts run a small demo test twice (a cart page that gains a promo banner and a button with a different corner radius), so the first run creates the baseline and the second fails. The demo tests are in `packages/playwright-visual-regression-diff/demo` and `packages/vitest-visual-regression-diff/demo`. Then the scripts record, in order: the failing run, `npx pixsame review` with the review page, and the passing run after the baseline is replaced.

## Keep it clean and small

- The scripts stop when the text in a frame contains a path of the recording machine (`assertClean` in `kit.mjs`). Look at the GIF before you commit it anyway.
- Keep every GIF under 500 kB. The README sits on GitHub and npm, and they load it for every visitor. Lower the width, the frame rate or the colours in `encode` if a GIF gets bigger.
