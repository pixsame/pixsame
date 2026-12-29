<p align="center">
  <a href="https://pixsame.com">
    <img src="https://raw.githubusercontent.com/pixsame/pixsame/main/assets/pixsame/pixsame-lockup-adaptive.svg" alt="pixsame logo" height="84">
  </a>
</p>

<h1 align="center">pixsame for Playwright</h1>

<p align="center">Visual regression tests for Playwright that say what changed, in words, and render the same everywhere.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@pixsame/playwright-visual-regression-diff"><img src="https://img.shields.io/npm/v/@pixsame/playwright-visual-regression-diff.svg" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@pixsame/playwright-visual-regression-diff"><img src="https://img.shields.io/npm/dm/@pixsame/playwright-visual-regression-diff.svg" alt="npm downloads"></a>
  <a href="https://github.com/pixsame/pixsame/actions/workflows/ci.yml"><img src="https://github.com/pixsame/pixsame/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="https://github.com/pixsame/pixsame/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@pixsame/playwright-visual-regression-diff.svg" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://pixsame.com/docs/integrations/playwright-reporter">Docs</a> ·
  <a href="#install">Install</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="https://github.com/pixsame/pixsame/issues">Issues</a> ·
  <a href="https://github.com/pixsame/pixsame/discussions">Discussions</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/pixsame/pixsame/main/packages/playwright-visual-regression-diff/docs/hero.gif" alt="A failing Playwright test that says what changed, the pixsame review page with the numbered changes, the diff and the slider, and the same test passing after Replace baseline" width="800">
</p>

> **Note**: version 0.x. The API is small on purpose and may change before 1.0.

## Why pixsame for Playwright

Playwright ships `toHaveScreenshot()`, and it is good. This package adds three things:

- **What changed, in words.** "One element moved down by 40 px", with each change listed by element and style, instead of only a pixel count.
- **The same pixels everywhere.** `remoteBrowser()` runs the browser in the official Playwright image while your runner, app and editor stay native, so local and CI screenshots come from one browser build, one set of fonts and one rasteriser.
- **One review flow.** Every comparison lands in the shared run manifest, so `npx pixsame review` and the GitHub App read Playwright, Cypress and Vitest runs alike.

## Why not `toHaveScreenshot()`

Playwright ships `toHaveScreenshot()`, and it is good. This package adds three things on top:

- **What changed, in words.** A failed comparison says "One element moved down by 40 px" and lists each change by element and style, instead of only a pixel count.
- **The same pixels everywhere.** `remoteBrowser()` runs the browser inside the official Playwright image and keeps the test runner, your app and your editor native, so local and CI screenshots come from the same browser build, fonts and rasteriser.
- **One review flow.** Every comparison lands in the shared run manifest, so a PR bot or `npx pixsame review` reads Playwright and Cypress runs alike.

## Install

```bash
npm i -D @pixsame/playwright-visual-regression-diff
```

`@playwright/test` >= 1.40 is a peer dependency. Node.js >= 20.9. Pre-releases are published on the `beta` and `canary` dist-tags.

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

| option                   | default                             | meaning                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `imagesPath`             | `'{spec_path}/__image_snapshots__'` | Where baselines live; relative paths resolve against `rootDir`. Tokens: `{spec_path}` (directory of the test file, whole segment only), `{platform}` (`{os}-{browser}`), `{os}` (`linux`, `darwin`, `win32`: the system the browser runs on, so `linux` with `remoteBrowser()` on any machine), `{browser}` (`chromium`, `firefox`, `webkit`). |
| `maxDiffThreshold`       | `0.01`                              | Maximum share of differing pixels, 0..1.                                                                                                                                                                                                                                                                                                       |
| `diffConfig`             | `{}`                                | [pixelmatch options](https://github.com/mapbox/pixelmatch#pixelmatchimg1-img2-output-width-height-options); `includeAA: false` unless you say otherwise.                                                                                                                                                                                       |
| `createMissingImages`    | `true`                              | Create the baseline from the first screenshot instead of failing.                                                                                                                                                                                                                                                                              |
| `updateImages`           | `false`                             | `true` overwrites every baseline without comparing; `'failures-only'` compares first and overwrites only the ones above the threshold. The environment variable `PIXSAME_UPDATE_IMAGES` (`true` or `failures-only`) overrides it for one run.                                                                                                  |
| `title`                  | test title path joined by spaces    | Screenshot name; repeated names within a test get `_#0`, `_#1`, ... A very long name is shortened, see below.                                                                                                                                                                                                                                  |
| `matchAgainstPath`       |                                     | Compare against this file instead of the derived baseline path (never token-expanded).                                                                                                                                                                                                                                                         |
| `screenshotConfig`       | `{}`                                | Passed to `page.screenshot()` / `locator.screenshot()`, e.g. `{ fullPage: true, mask: [...] }`.                                                                                                                                                                                                                                                |
| `deterministicRendering` | `true`                              | Disables CSS animations and hides the caret for the screenshot (`animations: 'disabled'`, `caret: 'hide'`).                                                                                                                                                                                                                                    |
| `analysis`               | `true`                              | Describe what changed when a comparison finds differences, e.g. "One element moved down by 40 px. Changed: added div.promo \"Free shipping\"." The sentence ends the failure message and is recorded in the run manifest as `extra.pixsame.analysis`. It never changes whether the comparison passes. See below.                               |

Screenshots are taken at the context's `deviceScaleFactor` (1 by default); nothing is rescaled.

**What changed, in words.** Right after each screenshot the package takes a snapshot of the page's layout (element boxes, text, a hash of each element's look; 6 to 40 KB) and stores it inside the PNG. When a later comparison fails, the analysis matches the elements of both snapshots, checks the answer against the pixels and names what moved and what was added or changed. Under that sentence the failure message lists each change on a line of its own, by element and by the style that changed (`button.checkout "Checkout": border-radius 8px → 4px`), ten lines at most; the manifest entry keeps up to twenty of them as `facts`. The report also gets the screenshot with each of those changes outlined and numbered (`<name>-changes.png`) and the numbered list as text (`pixsame: what changed`); `npx pixsame review` shows the same numbers as pins on the images. This works for page, full-page and element screenshots; a `clip` goes without a snapshot. A baseline made before this existed keeps working, described from its pixels alone and only when a move is clear, and it gets its snapshot the next time `updateImages` replaces it. The first comparison against such a baseline in a run says so in the terminal and as a `pixsame` annotation in the HTML report; `npx pixsame baselines --update` adds the snapshots to all of them. The snapshot carries the version of `@pixsame/analysis`; a baseline stamped by another version is treated like one without a snapshot.

**Long titles.** The file name is `<title>_#<n>.png`, and a failed comparison adds `<title>_#<n>.actual.png` next to it. ext4 takes file names of up to 255 bytes; NTFS and APFS take 255 UTF-16 units, which is never fewer characters. So a name longer than 244 bytes (bytes of UTF-8, not characters) is shortened the same way on every system: the start of the title that fits, then `~` and 8 hex digits of the SHA-256 of the whole title, then the counter, for example `a very long title … that goes~3f9c2a1b_#0.png`. The same title always gives the same name, and two long titles with the same start get different hashes. Names of 244 bytes or less are not touched. Only the file name is shortened, not the folders of `imagesPath`. On Windows a path this long can pass 260 characters, which Git only handles with `git config core.longpaths true`. Before this, some longer names still worked: up to 251 bytes while the comparison passed, and longer multi-byte names on macOS and Windows. A baseline that exists under such a name keeps it. A new screenshot with that title gets the short name.

### Baselines per browser or platform

Playwright projects commonly run the same test in several browsers. Add `{browser}` (or `{platform}`) to `imagesPath` so each gets its own folder:

```ts
use: {
  visualRegression: {
    imagesPath: '{spec_path}/__image_snapshots__/{browser}';
  }
}
```

If you replace the `browser` fixture with one that attaches to a browser running elsewhere (for example with `connectOverCDP`), the manifest still records it as `native`. This matters only if you want to tell native (local) runs apart from native (external) ones. If you do, give the external baselines their own `imagesPath` in the config that uses that fixture, so they don't mix with ones rendered locally:

```ts
use: {
  visualRegression: {
    imagesPath: '{spec_path}/__image_snapshots__/external-{browser}',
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
- `{os}` and `{platform}` in `imagesPath` name the container, not your machine: a remote baseline taken on a Mac lands in a `linux` folder, the same one a Linux machine using the image writes to.
- For byte-identical CI, run the same image there: on GitHub Actions, `container: { image: mcr.microsoft.com/playwright:v<version>-noble }` on the job, no `remoteBrowser()` needed.

## Run manifest

Every comparison is recorded in a manifest, an open JSON format documented at [visual-regression.dev/manifest](https://visual-regression.dev/manifest) and shared with the Cypress plugin. Each worker process writes `<outputDir>/visual-regression-manifest.playwright.w<workerIndex>.json`, so upload `outputDir` as a CI artifact. Use `visualRegressionManifestPath` to write it elsewhere (each worker still gets its own `.w<n>` suffix) or `false` to turn it off. Entries record where the pixels came from (`renderer.backend`: `native` or `docker`), and entries with different renderers are different baselines. With `remoteBrowser()`, `target.os` and `target.arch` are those of the container the browser runs in (`linux`), and `host` stays the machine that ran the tests.

Build tooling on the [`visual-regression-manifest`](https://www.npmjs.com/package/visual-regression-manifest) package (types, reader, writer and merger). The `visualRegressionManifest` worker fixture exposes the underlying `ManifestWriter` if you want to record something yourself.

## Development

```bash
pnpm --filter @pixsame/playwright-visual-regression-diff build
pnpm --filter @pixsame/playwright-visual-regression-diff test:integration     # unit tests, no browser needed
pnpm --filter @pixsame/playwright-visual-regression-diff test:smoke           # needs `npx playwright install chromium`
pnpm --filter @pixsame/playwright-visual-regression-diff test:smoke:remote    # needs Docker; pulls the Playwright image
```

The smoke tests write their baselines to `e2e/__image_snapshots__` (gitignored): the first run creates them, the second compares.

## Part of pixsame

| Package                                                                                                                          | For                                                         |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`@pixsame/cypress-plugin-visual-regression-diff`](https://www.npmjs.com/package/@pixsame/cypress-plugin-visual-regression-diff) | Cypress                                                     |
| [`@pixsame/playwright-visual-regression-diff`](https://www.npmjs.com/package/@pixsame/playwright-visual-regression-diff)         | Playwright                                                  |
| [`@pixsame/vitest-visual-regression-diff`](https://www.npmjs.com/package/@pixsame/vitest-visual-regression-diff)                 | Vitest browser mode                                         |
| [`@pixsame/analysis`](https://www.npmjs.com/package/@pixsame/analysis)                                                           | The "what changed, in words" engine the three above share   |
| [`pixsame`](https://www.npmjs.com/package/pixsame)                                                                               | Command line: review runs, refresh baselines, check an edit |
| [GitHub App](https://github.com/pixsame/github-app)                                                                              | Review and approve in a pull request                        |

## Contributing

Bug reports and pull requests are welcome. Start with [CONTRIBUTING.md](https://github.com/pixsame/pixsame/blob/main/CONTRIBUTING.md). For a security problem, see [SECURITY.md](https://github.com/pixsame/pixsame/blob/main/SECURITY.md).

## License

[MIT](https://github.com/pixsame/pixsame/blob/main/LICENSE) © [pixsame](https://pixsame.com)
