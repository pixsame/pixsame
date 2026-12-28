<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/pixsame/pixsame/main/assets/pixsame/pixsame-signet-dark.svg">
    <img src="https://raw.githubusercontent.com/pixsame/pixsame/main/assets/pixsame/pixsame-signet-light.svg" alt="pixsame logo" height="56">
  </picture>
</p>

# pixsame for Vitest

Published as `@pixsame/vitest-visual-regression-diff`. Visual regression testing for [Vitest browser mode](https://vitest.dev/guide/browser/): call `matchImage` in a test, and it compares the screenshot with a baseline kept in your repo, writes a diff when it changes and describes what changed in words. It uses the same comparison, baseline format and [run manifest](https://visual-regression.dev/manifest) as the [Cypress plugin](../cypress-plugin-visual-regression-diff/README.md) and the [Playwright package](../playwright-visual-regression-diff/README.md), so baselines and CI tooling work for all three runners.

> Status: 0.x. The API is small on purpose and may still change before 1.0.

## Why not `toMatchScreenshot()`

Vitest has its own screenshot assertion, [`toMatchScreenshot()`](https://vitest.dev/guide/browser/visual-regression-testing), and you can keep using it next to this package. `matchImage` is a separate assertion with its own baselines. It adds two things:

- **What changed, in words.** A failed comparison says "One element moved down by 40 px" and lists each change by element and style.
- **One review flow.** Every comparison lands in the shared run manifest, so `npx pixsame review` and a pull request bot read Vitest, Playwright and Cypress runs alike.

`toMatchScreenshot()` does one thing `matchImage` does not: it retries until two screenshots in a row are equal. `matchImage` takes one screenshot.

## Install

```bash
npm i -D @pixsame/vitest-visual-regression-diff
```

`vitest` >= 4.1 is a peer dependency, with browser mode set up. The tests of this package run on Vitest 5.1 with the Playwright provider (`@vitest/browser-playwright`) in Chromium; Vitest 4.1 was checked by hand. Node.js >= 20.9. Pre-releases are published on the `beta` and `canary` dist-tags.

## Use

Add the plugin to your Vitest config:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { visualRegression } from '@pixsame/vitest-visual-regression-diff';

export default defineConfig({
  plugins: [visualRegression()],
  test: {
    browser: {
      enabled: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
});
```

Without the plugin, importing `matchImage` fails with `Failed to resolve import "virtual:pixsame/vitest-runtime"`.

Then call `matchImage` in a browser-mode test:

```ts
// src/card.test.ts
import { test } from 'vitest';
import { page } from 'vitest/browser';
import { matchImage } from '@pixsame/vitest-visual-regression-diff/browser';

test('card', async () => {
  document.body.innerHTML = '<button class="buy">Buy</button>';
  await matchImage(page.getByRole('button')); // named after the test
  await matchImage(undefined, { title: 'whole page' });
});
```

`matchImage(target?, options?)` takes a screenshot of `target` (a locator from `vitest/browser` or a DOM element), compares it with the baseline and:

- **passes** when the share of differing pixels is within `maxDiffThreshold`, leaving only the baseline on disk;
- **creates** the baseline from the screenshot when there is none (`createMissingImages`, on by default);
- **fails** the test otherwise and keeps `<name>.actual.png` and `<name>.diff.png` next to the baseline. The error names the three files. To replace baselines after a run, `npx pixsame review` opens a page with the same images, what changed in words and a Replace button.

Without a target it captures the `<body>` of the page the test runs in, like `page.screenshot()` of `vitest/browser`. The image is as large as `<body>`: it can be shorter than the viewport, and taller.

It resolves to `{ status, message, diffValue, imgPath, imgNewPath, imgDiffPath }`.

The screenshot is taken by `page.screenshot()` of `vitest/browser`, so `matchImage` shares its limits: it does not work in a concurrent test (`test.concurrent`), and it needs a browser provider that can take screenshots. It writes files, so it also needs `api.allowWrite`, which Vitest turns off when its server is exposed to the network.

### Options

Per call, or globally as the argument of `visualRegression()`:

```ts
export default defineConfig({
  plugins: [
    visualRegression({
      maxDiffThreshold: 0.01,
      imagesPath: '{spec_path}/__image_snapshots__',
      // where the manifests go (relative to root), one file per project; `false` turns it off
      // default: `test-results/visual-regression-manifest.vitest.<project>.json`
      manifestPath: undefined,
    }),
  ],
});
```

| option                   | default                             | meaning                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `imagesPath`             | `'{spec_path}/__image_snapshots__'` | Where baselines live; relative paths resolve against the project `root`. Tokens: `{spec_path}` (directory of the test file, whole segment only), `{platform}` (`{os}-{browser}`), `{os}` (`linux`, `darwin`, `win32`: the system Vitest runs on), `{browser}` (the browser of the instance, e.g. `chromium`), `{project}` (the name of the Vitest project; an instance without a name is named after its browser). |
| `maxDiffThreshold`       | `0.01`                              | Maximum share of differing pixels, 0..1.                                                                                                                                                                                                                                                                                                                                                                           |
| `diffConfig`             | `{}`                                | [pixelmatch options](https://github.com/mapbox/pixelmatch#pixelmatchimg1-img2-output-width-height-options); `includeAA: false` unless you say otherwise.                                                                                                                                                                                                                                                           |
| `createMissingImages`    | `true`                              | Create the baseline from the first screenshot instead of failing.                                                                                                                                                                                                                                                                                                                                                  |
| `updateImages`           | `false`                             | `true` overwrites every baseline without comparing; `'failures-only'` compares first and overwrites only the ones above the threshold. The environment variable `PIXSAME_UPDATE_IMAGES` (`true` or `failures-only`) overrides it for one run. Vitest's `--update` flag does not change baselines of `matchImage`.                                                                                                  |
| `title`                  | test title path joined by spaces    | Screenshot name; repeated names within a test get `_#0`, `_#1`, ... A very long name is shortened, see below.                                                                                                                                                                                                                                                                                                      |
| `matchAgainstPath`       |                                     | Compare against this `.png` file instead of the derived baseline path (never token-expanded).                                                                                                                                                                                                                                                                                                                      |
| `screenshotConfig`       | `{}`                                | Passed to `page.screenshot()` of `vitest/browser`, e.g. `{ mask: [...] }` with the Playwright provider. Set it per call when it holds locators or elements. The manifest records it, see below.                                                                                                                                                                                                                    |
| `deterministicRendering` | `true`                              | Disables CSS animations and hides the caret for the screenshot (`animations: 'disabled'`, `caret: 'hide'`). Only with the Playwright provider; other providers have no such options.                                                                                                                                                                                                                               |
| `analysis`               | `true`                              | Describe what changed when a comparison finds differences, e.g. "One element moved down by 40 px. Changed: added div.promo \"Free shipping\"." The sentence is part of the failure message and is recorded in the run manifest as `extra.pixsame.analysis`. It never changes whether the comparison passes.                                                                                                        |
| `manifestPath`           | see above                           | Only in `visualRegression()`. Where the run manifest goes; `false` turns it off.                                                                                                                                                                                                                                                                                                                                   |

Screenshots are taken at the device scale factor of the browser context; nothing is rescaled.

**What changed, in words.** Right after each screenshot the package takes a snapshot of the page's layout (element boxes, text, a hash of each element's look) and stores it inside the PNG. When a later comparison fails, the analysis matches the elements of both snapshots, checks the answer against the pixels and names what moved and what was added or changed. Under that sentence the failure message lists each change on a line of its own, by element and by the style that changed (`button "Buy": border-color rgb(59, 130, 246) → rgb(255, 0, 0)`). `npx pixsame review` shows the changes as numbered pins on the images. A baseline made before this existed keeps working, described from its pixels alone, and it gets its snapshot the next time `updateImages` replaces it. The first comparison against such a baseline in a run says so in the terminal. See [`@pixsame/analysis`](https://www.npmjs.com/package/@pixsame/analysis) for how the analysis works.

**What the manifest records of `screenshotConfig`.** Each entry has the options of its comparison under `extra.pixsame.options`. Strings, finite numbers, booleans, `null`, arrays and plain objects are recorded as they are, at any depth. A locator is recorded as `{ "locator": "<its selector>" }` and a DOM element as `{ "element": "button#buy.primary" }` (tag, id and classes). Every other value is named in place and not copied: `"[function]"`, `"[symbol]"`, `"[bigint]"`, `"[number NaN]"`, `"[number Infinity]"`, any other object by its class tag (`"[object Date]"`, `"[object Map]"`, `"[object Object]"` for an instance of a class), `"[circular]"` for a value inside itself and `"[too deep]"` below 8 levels. As in JSON, a key set to `undefined` is left out and `undefined` in an array is `null`. So `{ mask: [page.getByRole('button')], maskColor: '#f0f' }` is recorded as `{ "mask": [{ "locator": "internal:role=button" }], "maskColor": "#f0f" }`. The `screenshotConfig` of `visualRegression()` is sent to the browser as JSON, so it has to be plain JSON; the plugin throws on anything else. Pass locators, elements and other values per call.

**Long titles.** The file name is `<title>_#<n>.png`, and a failed comparison adds `<title>_#<n>.actual.png` next to it. ext4 takes file names of up to 255 bytes; NTFS and APFS take 255 UTF-16 units, which is never fewer characters. So a name longer than 244 bytes (bytes of UTF-8, not characters) is shortened the same way on every system: the start of the title that fits, then `~` and 8 hex digits of the SHA-256 of the whole title, then the counter, for example `a very long title … that goes~3f9c2a1b_#0.png`. The same title always gives the same name, and two long titles with the same start get different hashes. Names of 244 bytes or less are not touched. Only the file name is shortened, not the folders of `imagesPath`. On Windows a path this long can pass 260 characters, which Git only handles with `git config core.longpaths true`.

### Baselines per browser or platform

The default `imagesPath` has no browser in it, so two browser instances that run the same test compare against the same file. Add `{browser}` (or `{platform}`) so each gets its own folder:

```ts
visualRegression({
  imagesPath: '{spec_path}/__image_snapshots__/{browser}',
});
```

Two instances of the same browser, for example a desktop and a mobile viewport, need names (`instances: [{ browser: 'chromium', name: 'mobile', ... }]`) and `{project}` in `imagesPath`. The manifest then records the name as the `variant` of each entry.

Screenshots differ between operating systems too. If you create baselines on macOS and compare on Linux CI, expect differences in text rendering. `{os}` keeps them apart; running the tests in one container image everywhere removes the difference.

## Run manifest

Every comparison is recorded in a manifest, an open JSON format documented at [visual-regression.dev/manifest](https://visual-regression.dev/manifest) and shared with the Cypress plugin and the Playwright package. Each Vitest project (each browser instance) writes `test-results/visual-regression-manifest.vitest.<project>.json` in its `root`. A sharded run (`--shard=1/3`) adds `.shard-1-of-3` to the name, so the shards can be uploaded together. A run starts by removing the manifests its projects wrote before. Add `test-results` to `.gitignore`. Use `manifestPath` to write the manifest elsewhere (each project still gets its own suffix) or `false` to turn it off.

On CI, upload the manifests and the `__image_snapshots__` folders in one artifact, so the images keep their place relative to the manifest. On GitHub Actions, with tests in `src`:

```yaml
- run: npx vitest run
- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: visual-regression
    path: |
      test-results/visual-regression-manifest.*.json
      src/**/__image_snapshots__/**
```

The manifest records the machine that runs Vitest as the place the browser runs (`target.os`, `target.arch`) and the browser as a `native` renderer. If the provider connects to a browser on another machine (`connectOptions` of the Playwright provider), the manifest does not know that.

Build tooling on the [`visual-regression-manifest`](https://www.npmjs.com/package/visual-regression-manifest) package (types, reader, writer and merger).

## Development

```bash
pnpm --filter @pixsame/vitest-visual-regression-diff... build
pnpm --filter @pixsame/vitest-visual-regression-diff test:integration   # unit tests, no browser needed
pnpm --filter @pixsame/vitest-visual-regression-diff test:smoke         # Vitest browser mode; needs `pnpm exec playwright install chromium`
```

The smoke tests write their baselines to `e2e/__image_snapshots__` (gitignored): the first run creates them, the second compares. The [conformance suite](../conformance/README.md) runs this package through the same scenarios as the Cypress and Playwright packages.
