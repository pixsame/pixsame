# pixsame for Playwright

Published as `@pixsame/playwright-visual-regression-diff`. Visual regression testing for [Playwright](https://playwright.dev) with the same `matchImage` flow, baseline layout, run manifest and CI tooling as [`@frsource/cypress-plugin-visual-regression-diff`](../cypress-plugin-visual-regression-diff/README.md), plus an optional remote browser in Docker so that the pixels you approve locally are the pixels CI produces.

> Status: 0.x, published on the `next` dist-tag. The API below is small on purpose and may still change before 1.0.

## Why another Playwright screenshot tool

Playwright ships `toHaveScreenshot()`, and it is good. This package exists for teams that already use the Cypress plugin (or its GitHub App) and want one baseline format, one manifest and one review workflow across both runners:

- The comparison is the same: `pixelmatch` with `includeAA: false`, the same padding for size mismatches, the same `<name>_#n.png` / `.actual.png` / `.diff.png` files, the same PNG marker. So a baseline recorded by the Cypress plugin is a valid baseline here and vice versa. One default differs until the plugin's 5.0: the 4.x plugin compares with `includeAA: true`, so a diff that passes here can still fail there by a few anti-aliased pixels unless you set `diffConfig: { includeAA: false }` on the Cypress side too.
- The run manifest is the same too. Every comparison lands in a `visual-regression-manifest.playwright.w<n>.json` next to Playwright's test results, written through [`visual-regression-manifest`](https://www.npmjs.com/package/visual-regression-manifest), the runner-agnostic [standard](https://visual-regression.dev/manifest) the GitHub App and other consumers read. Only the `runner` block is Playwright-specific.
- `remoteBrowser()` runs the browser inside the official Playwright image and keeps the test runner, your app and your editor native, so local and CI screenshots come from the same browser build, fonts and rasteriser.

## Install

```bash
npm i -D @pixsame/playwright-visual-regression-diff
```

`@playwright/test` >= 1.40 is a peer dependency. Node.js >= 20.9. Pre-releases are published on the `next` dist-tag: `npm i -D @pixsame/playwright-visual-regression-diff@next`.

## Use

```ts
// tests/home.spec.ts
import { test, expect } from '@pixsame/playwright-visual-regression-diff';

test('home page', async ({ page, matchImage }) => {
  await page.goto('/');
  await matchImage(); // whole viewport, named after the test
  await matchImage(page.getByRole('navigation'), { title: 'nav' });
});
```

`test` is Playwright's `test` extended with a `matchImage` fixture. If you already extend `test` yourself, merge the fixtures instead:

```ts
import { test as base } from '@playwright/test';
import { visualRegressionFixtures } from '@pixsame/playwright-visual-regression-diff';

export const test = base.extend(visualRegressionFixtures);
```

`matchImage(target?, options?)` takes a screenshot of `target` (a `Page` or a `Locator`, the page by default), compares it with the baseline and:

- **passes** when the share of differing pixels is within `maxDiffThreshold`, leaving only the baseline on disk;
- **creates** the baseline from the screenshot when there is none (`createMissingImages`, on by default);
- **fails** the test otherwise, keeps `<name>.actual.png` and `<name>.diff.png` next to the baseline and attaches baseline, actual and diff to the Playwright report as `<name>-expected.png`, `<name>-actual.png` and `<name>-diff.png`, the names Playwright's HTML report and UI mode turn into their image viewer (diff, actual, expected, side by side, slider). To replace baselines after a run, `npx pixsame review` opens a page with the same images, what changed in words and a Replace button; Playwright's own reports have no place for such a button, so each failure also carries a text attachment, `pixsame: review and replace baselines`, whose copy button gives you that command.

It resolves to `{ status, message, diffValue, imgPath, imgNewPath, imgDiffPath, img, imgNew, imgDiff }`.

### Options

Per call, or globally through `use` in `playwright.config.ts`:

```ts
export default defineConfig({
  use: {
    visualRegression: {
      maxDiffThreshold: 0.01,
      imagesPath: '{spec_path}/__image_snapshots__',
    },
    // where the manifests go (relative to rootDir), one file per worker process; `false` turns it off
    // default: `<outputDir>/visual-regression-manifest.playwright.w<workerIndex>.json`
    visualRegressionManifestPath: undefined,
  },
});
```

| option                   | default                             | meaning                                                                                                                                                                                                                                                                                                          |
| ------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `imagesPath`             | `'{spec_path}/__image_snapshots__'` | Where baselines live; relative paths resolve against `rootDir`. Tokens: `{spec_path}` (directory of the test file, whole segment only), `{platform}` (`{os}-{browser}`), `{os}` (`linux`, `darwin`, `win32`), `{browser}` (`chromium`, `firefox`, `webkit`).                                                     |
| `maxDiffThreshold`       | `0.01`                              | Maximum share of differing pixels, 0..1.                                                                                                                                                                                                                                                                         |
| `diffConfig`             | `{}`                                | [pixelmatch options](https://github.com/mapbox/pixelmatch#pixelmatchimg1-img2-output-width-height-options); `includeAA: false` unless you say otherwise.                                                                                                                                                         |
| `createMissingImages`    | `true`                              | Create the baseline from the first screenshot instead of failing.                                                                                                                                                                                                                                                |
| `updateImages`           | `false`                             | `true` overwrites every baseline without comparing; `'failures-only'` compares first and overwrites only the ones above the threshold. The environment variable `PIXSAME_UPDATE_IMAGES` (`true` or `failures-only`) overrides it for one run.                                                                    |
| `title`                  | test title path joined by spaces    | Screenshot name; repeated names within a test get `_#0`, `_#1`, ...                                                                                                                                                                                                                                              |
| `matchAgainstPath`       |                                     | Compare against this file instead of the derived baseline path (never token-expanded).                                                                                                                                                                                                                           |
| `screenshotConfig`       | `{}`                                | Passed to `page.screenshot()` / `locator.screenshot()`, e.g. `{ fullPage: true, mask: [...] }`.                                                                                                                                                                                                                  |
| `deterministicRendering` | `true`                              | Disables CSS animations and hides the caret for the screenshot (`animations: 'disabled'`, `caret: 'hide'`).                                                                                                                                                                                                      |
| `analysis`               | `true`                              | Describe what changed when a comparison finds differences, e.g. "One element moved down by 40 px. Changed: added div.promo \"Free shipping\"." The sentence ends the failure message and is recorded in the run manifest as `extra.pixsame.analysis`. It never changes whether the comparison passes. See below. |

Screenshots are taken at the context's `deviceScaleFactor` (1 by default); nothing is rescaled.

**What changed, in words.** Right after each screenshot the package takes a snapshot of the page's layout (element boxes, text, a hash of each element's look; 6 to 40 KB) and stores it inside the PNG. When a later comparison fails, the analysis matches the elements of both snapshots, checks the answer against the pixels and names what moved and what was added or changed. Under that sentence the failure message lists each change on a line of its own, by element and by the style that changed (`button.checkout "Checkout": border-radius 8px → 4px`), ten lines at most; the manifest entry keeps up to twenty of them as `facts`. The report also gets the screenshot with each of those changes outlined and numbered (`<name>-changes.png`) and the numbered list as text (`pixsame: what changed`); `npx pixsame review` shows the same numbers as pins on the images. This works for page, full-page and element screenshots; a `clip` goes without a snapshot. A baseline made before this existed keeps working, described from its pixels alone and only when a move is clear, and it gets its snapshot the next time `updateImages` replaces it. The first comparison against such a baseline in a run says so in the terminal and as a `pixsame` annotation in the HTML report; `npx pixsame baselines --update` adds the snapshots to all of them. The snapshot carries the version of `@pixsame/analysis`; a baseline stamped by another version is treated like one without a snapshot.

### Baselines per browser or platform

Playwright projects commonly run the same test in several browsers. Add `{browser}` (or `{platform}`) to `imagesPath` so each gets its own folder:

```ts
use: {
  visualRegression: {
    imagesPath: '{spec_path}/__image_snapshots__/{browser}';
  }
}
```

If you replace the `browser` fixture with one that attaches to a browser running elsewhere (for example with `connectOverCDP`), the manifest still records it as `native`. This matters only if you want to tell native (local) runs apart from native (external) ones, and you may not. If you do, give the external baselines their own `imagesPath` in the config that uses that fixture, so they don't mix with ones rendered locally:

```ts
use: {
  visualRegression: {
    imagesPath: '{spec_path}/__image_snapshots__/external-{browser}';
  }
}
```

## Remote browser in Docker

Chrome hands text rasterisation to the OS, so a macOS screenshot never matches a Linux CI screenshot byte for byte. Playwright can split the runner from the browser, which is the cleanest fix: the tests, your dev server and your editor stay on the host, only the browser runs in a pinned image.

```ts
// playwright.config.ts
import { defineConfig } from '@playwright/test';
import { remoteBrowser } from '@pixsame/playwright-visual-regression-diff/remote';

const remote = remoteBrowser({ keepAlive: true });

export default defineConfig({
  globalSetup: remote.globalSetup,
  globalTeardown: remote.globalTeardown,
  use: {
    connectOptions: remote.connectOptions,
    baseURL: 'http://localhost:3000',
  },
});
```

What happens: the global setup finds or starts a container from `mcr.microsoft.com/playwright:v<your @playwright/test version>-noble` running `playwright run-server`, waits until it answers, and every test connects to it through Playwright's own `connectOptions`. `exposeNetwork: '<loopback>'` (the default) lets the remote browser reach `localhost` of the machine running the tests, so a dev server needs no changes. All three browsers are in the image, so `browserName` picks the one you want.

| option              | default                                         |                                                                                                     |
| ------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `port`              | `3000`                                          | Host port; fixed because `playwright.config` needs the endpoint before anything runs.               |
| `playwrightVersion` | detected from `node_modules`                    | Has to equal the version your tests run with; the image tag is derived from it.                     |
| `image`             | `mcr.microsoft.com/playwright:v<version>-noble` | Any image that can run `npx playwright run-server`.                                                 |
| `keepAlive`         | `false`                                         | Leave the container running so the next `playwright test` skips the cold start.                     |
| `exposeNetwork`     | `'<loopback>'`                                  | Playwright's `connectOptions.exposeNetwork`; `false` to disable (then use `host.docker.internal`).  |
| `dockerArgs`        | `[]`                                            | Extra `docker run` arguments, e.g. `['--platform=linux/amd64']` for parity with an amd64 CI runner. |
| `startTimeoutMs`    | `600000`                                        | Includes the image pull on first use (about 2 GB).                                                  |

Things to know:

- The first run pulls the image, which takes minutes. `docker pull` it ahead of time or bake it into your CI image.
- Docker is detected, never launched. When the daemon is not reachable the error says so, with the fix; nothing falls back silently. Anything speaking the Docker API works (Docker Desktop, OrbStack, Colima, Podman with the docker CLI, Rancher Desktop).
- Rendering in the container has full fidelity: canvas, WebGL, video frames and cross-origin frames are all real. What you trade is the local browser's fonts and a few hundred milliseconds of connection setup.
- Keep remote baselines apart from native ones, for instance with `imagesPath: '{spec_path}/__image_snapshots__/remote-{browser}'` in the remote config. The manifest records the difference either way (see below).
- For byte-identical CI, run the same image there: on GitHub Actions, `container: { image: mcr.microsoft.com/playwright:v<version>-noble }` on the job, no `remoteBrowser()` needed.

## Run manifest

Each worker process writes `<outputDir>/visual-regression-manifest.playwright.w<workerIndex>.json` (Playwright clears `outputDir` at the start of a run, so there are never stale files). The label is Playwright's `workerIndex`, which is unique for the whole run: after a test failure Playwright restarts the worker, and the new process gets a new file instead of overwriting the one with the failure in it. A configured `visualRegressionManifestPath: 'reports/run.json'` gets the same treatment (`reports/run.w0.json`, `reports/run.w1.json`, ...). The file is written through [`visual-regression-manifest`](https://www.npmjs.com/package/visual-regression-manifest), which owns the format: the JSON Schema, the TypeScript types, a validating reader and a merger that treats the files of several workers like the manifests of several machines. Consumers glob `**/visual-regression-manifest{,.*}.json` (`MANIFEST_FILE_GLOB` in that package), so the GitHub App and other tooling built for the Cypress plugin pick these files up unchanged.

Two blocks are worth calling out:

- `runner`: `{ name: 'playwright', version, mode: 'run', configFile, browser, baseUrl, viewport, retries, project, testDir, outputDir, workers, shard, parallelIndex, workerIndex }`.
- `renderer` (per entry): where the pixels came from. `{ backend: 'native', browser, browserVersion }` for a locally installed browser; `{ backend: 'docker', browser, browserVersion, rendererVersion, imageDigest }` when `remoteBrowser()` is in use, where `rendererVersion` is the Playwright version of the image and `imageDigest` its content digest. Entries with different renderers are different baselines; the GitHub App keys and labels them separately.

Every entry records the resolved `matchImage` options in the shared vocabulary (`imagesPath`, `maxDiffThreshold`, `diffConfig`, `createMissingImages`, `updateImages`, `title`, `matchAgainstPath`, `screenshotConfig` without callbacks). `forceDeviceScaleFactor` is always `false` here: Playwright screenshots come at the context's `deviceScaleFactor`.

The `visualRegressionManifest` worker fixture exposes the underlying `ManifestWriter` (`null` when `visualRegressionManifestPath: false`) if you want to record something yourself.

## Relation to the Cypress plugin and what is next

This package is the Playwright adapter from the renderer design that drives v5 of the Cypress plugin. Cypress cannot drive a remote browser, so there the plan is a DOM-snapshot sidecar; Playwright can, so the remote browser came first here. Planned next, in this order:

1. A shared core package for the comparison and the path tokens (today that code is mirrored between the two packages; the manifest is already shared through `visual-regression-manifest`).
2. `{browser}` naming the renderer's browser explicitly once several renderers per run are possible.
3. DOM-snapshot capture (`page.evaluate` + `page.on('response')`) for the hosted renderer and for uploading snapshots alongside images.
4. A `toMatchImage()` matcher for people who prefer `expect(page).toMatchImage()` over the fixture.

## Development

```bash
pnpm --filter @pixsame/playwright-visual-regression-diff build
pnpm --filter @pixsame/playwright-visual-regression-diff test:integration     # unit tests, no browser needed
pnpm --filter @pixsame/playwright-visual-regression-diff test:smoke           # needs `npx playwright install chromium`
pnpm --filter @pixsame/playwright-visual-regression-diff test:smoke:remote    # needs Docker; pulls the Playwright image
```

The smoke tests write their baselines to `e2e/__image_snapshots__` (gitignored): the first run creates them, the second compares.
