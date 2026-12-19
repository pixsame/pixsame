<p align="center">
  <a href="https://www.npmjs.com/package/@pixsame/cypress-plugin-visual-regression-diff">
    <img src="https://img.shields.io/npm/v/@pixsame/cypress-plugin-visual-regression-diff.svg" alt="NPM version badge">
  </a>
  <a href="https://www.npmjs.com/package/@pixsame/cypress-plugin-visual-regression-diff">
    <img src="https://img.shields.io/npm/dt/@pixsame/cypress-plugin-visual-regression-diff.svg" alt="NPM total downloads badge">
  </a>
  <a href="https://qlty.sh/gh/FRSOURCE/projects/cypress-plugin-visual-regression-diff">
    <img src="https://qlty.sh/gh/FRSOURCE/projects/cypress-plugin-visual-regression-diff/maintainability.svg" alt="Qlty maintainability badge">
  </a>
 <a href="https://qlty.sh/gh/FRSOURCE/projects/cypress-plugin-visual-regression-diff">
    <img src="https://qlty.sh/gh/FRSOURCE/projects/cypress-plugin-visual-regression-diff/coverage.svg" alt="Qlty Code Coverage badge">
  </a>
  <a href="https://github.com/semantic-release/semantic-release">
    <img src="https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg" alt="semantic-relase badge">
  </a>
  <a href="https://github.com/pixsame/pixsame/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/pixsame/pixsame.svg" alt="license MIT badge">
  </a>
</p>

<p align="center">
  <img src="https://github.com/pixsame/pixsame/blob/main/assets/logo.svg" alt="Cypress Plugin Visual Regression Diff logo" height="120px"/>
</p>

<h1 align="center">Plugin for Cypress - Visual Regression Diff</h1>
<p align="center">Perform visual regression test with a nice GUI as help. 💅 <i>Only&nbsp;for&nbsp;Cypress!</i> Both e2e and component-testing compatible 💪</p>

> 📣 **We've just become pixsame, and our ecosystem is growing!** Read the [official announcement](https://github.com/pixsame/pixsame/issues/437) for more details.

<p align="center">
  <a href="#getting-started">Getting Started</a>
  ·
  <a href="#usage">Usage</a>
  ·
  <a href="#faq">FAQ</a>
  ·
  <a href="#migrating-from-frsourcecypress-plugin-visual-regression-diff">Migrating from @frsource</a>
  ·
  <a href="https://github.com/pixsame/pixsame/issues">File an Issue</a>
  ·
  <a href="https://github.com/pixsame/pixsame/discussions">Have a question or an idea?</a>
  <br>
</p>

<p align="center">
  <br>
  <i>Plugin for visual regression testing that provides smooth experience:
    <br>Specify threshold below which the test will fail.
    <br>Quickly preview old &amp; new screenshot directly in the Cypress UI.
    <br>Find visual changes using images diff.
    <br>Published as treeshakeable bundles, separate for JS ES5 or modern bundlers thanks to <a href="https://www.npmjs.com/package/microbundle">microbundle</a>.
    <br>Working with every bundler (tested on webpack, vite, rollup),
    <br>Provides proper typings as is written completely in <a href="https://www.typescriptlang.org">typescript</a>.</i>
  <br>
  <br>
</p>

![frsource-visual-testing-example](https://user-images.githubusercontent.com/10456649/191988386-2be2ea14-7b7a-4048-a14e-0cad8d21e214.gif)

## Getting started

### Installation

The plugin requires Node.js 20.9 or newer. You can install this library using your favorite package manager:

```bash
# npm
npm install --save-dev @pixsame/cypress-plugin-visual-regression-diff

# yarn
yarn add -D @pixsame/cypress-plugin-visual-regression-diff

# pnpm
pnpm add -D @pixsame/cypress-plugin-visual-regression-diff
```

Next, you need to import the library:

- first, in your support file (located by default in `cypress/support/index.js`):

```ts
// typescript / ES6
import '@pixsame/cypress-plugin-visual-regression-diff';

// javascript
require('@pixsame/cypress-plugin-visual-regression-diff');
```

- secondly, in `cypress.config.js` (or `cypress.config.ts`):

```ts
// typescript / ES6
import { defineConfig } from 'cypress';
import { initPlugin as initVisualRegressionPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';

export default defineConfig({
  // initPlugin must be called in the section where it is used: e2e or component
  e2e: {
    setupNodeEvents(on, config) {
      initVisualRegressionPlugin(on, config);
    },
  },
  component: {
    setupNodeEvents(on, config) {
      initVisualRegressionPlugin(on, config);
    },
  },
});
```

That's it - now let's see how to use the library in [usage section](#usage).

## Usage

Once installed, the library might be used by writing in your test:

```ts
cy.get('.an-element-of-your-choice').matchImage();
```

Or, if you would like to make a screenshot of whole document:

```ts
cy.matchImage();
```

`matchImage` command will do a screenshot and compare it with image from a previous run. In case of regression the test will fail and you'll get a "See comparison" button to see what's a root of a problem.

## Example

Still got troubles with installation? Have a look at [examples directory of this repo](./examples) to see how this plugin can be used in e2e or component-testing Cypress environment within your project.

## Automatic clean up of unused images

It's useful to remove screenshots generated by the visual regression plugin that are not used by any test anymore.
Enable this feature via expose variable and enjoy freed up storage space 🚀:

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionCleanupUnusedImages=true"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionCleanupUnusedImages=true"
```

## Run manifest (CI integration)

From 1.1 on, every run writes a JSON manifest listing each `matchImage` comparison: which test it came from, whether it passed, failed, created or updated its baseline, the diff ratio, and the project-relative paths of the baseline, `.actual.png` and `.diff.png` files. Next to the entries it records where the run happened (CI provider, repository, commit, pull request, run id) and what it ran with (browser, specs, config file, plugin options), so a tool reading the file can report on the right PR, download the right artifact, or re-run the same comparisons. It is meant for CI tooling (PR comments, review dashboards, approval bots) that runs after Cypress is done.

The format is an open, runner-agnostic standard built upon [CTRF](https://ctrf.io) and documented at [visual-regression.dev/manifest](https://visual-regression.dev/manifest). The npm package [`visual-regression-manifest`](https://www.npmjs.com/package/visual-regression-manifest) ships the JSON Schema, the TypeScript types, a validating reader, a merger for the manifests of a whole run and converters for tools that write no manifest of their own (Playwright's `toHaveScreenshot`, Vitest, jest-image-snapshot, BackstopJS, CTRF reports, plain image files). Build your tooling on that package rather than on this plugin.

By default the file lands next to your other Cypress artifacts, at `<screenshotsFolder>/visual-regression-manifest.<testingType>.json` (e.g. `cypress/screenshots/visual-regression-manifest.e2e.json`). Upload it together with your snapshots directory as a CI artifact.

```jsonc
{
  "reportFormat": "visual-regression-manifest",
  "specVersion": "1.0.0-beta.3",
  "createdAt": "2026-09-22T10:00:00.000Z",
  "updatedAt": "2026-09-22T10:03:12.481Z",
  "projectDir": "cypress/screenshots", // where the directory of this file is inside the repository
  "host": {
    // the machine that ran the tests
    "os": {
      "name": "linux",
      "version": "Ubuntu - 24.04",
      "release": "6.8.0-1021-azure",
    },
    "arch": "x64",
  },
  "ci": {
    "provider": "github",
    "repositoryName": "acme/app",
    "repositoryUrl": "https://github.com/acme/app",
    "commit": "0f1e2d…", // on pull_request events: the merge commit
    "ref": "refs/pull/42/merge",
    "branchName": "feat/new-header",
    "pullRequest": {
      "number": 42,
      "headSha": "9a8b7c…",
      "headRef": "feat/new-header",
      "baseRef": "main",
    },
    "event": "pull_request",
    "buildId": "1234567890",
    "buildName": "CI",
    "buildUrl": "https://github.com/acme/app/actions/runs/1234567890/attempts/1",
    "runAttempt": "1",
    "job": "e2e",
  },
  "tool": {
    "name": "@pixsame/cypress-plugin-visual-regression-diff",
    "version": "1.1.0",
    // global pluginVisualRegression* options, prefix stripped
    "config": { "updateImages": "failures-only" },
  }, // what wrote the file
  "runner": {
    "name": "cypress",
    "version": "16.1.0",
    "baseUrl": "http://localhost:3000",
    "configFile": "../../cypress.config.ts",
    "specs": ["../e2e/home.cy.ts"], // only known in run mode
    "extra": {
      "cypress": {
        "testingType": "e2e",
        "mode": "run",
        "specPattern": "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
      },
    },
  },
  "target": {
    // what the screenshots are pictures of
    "kind": "browser",
    "os": { "name": "linux" },
    "arch": "x64",
    "browser": {
      "name": "chrome",
      "version": "130.0.0.0",
      "family": "chromium",
      "headless": true,
    },
    "viewport": { "width": 1280, "height": 720 },
  },
  "summary": {
    "entries": 1,
    "passed": 0,
    "failed": 1,
    "missingBaseline": 0,
    "created": 0,
    "updated": 0,
    "approved": 0,
    "needsHuman": 1,
  },
  "entries": [
    {
      "name": "home page renders_#0",
      "test": {
        "filePath": "../e2e/home.cy.ts",
        "titlePath": ["home page", "renders"],
        "retry": 0,
      },
      "status": "failed",
      "comparison": {
        "diffRatio": 0.0231,
        "maxDiffRatio": 0.01,
        "engine": { "name": "pixelmatch" },
        "options": { "threshold": 0.1 }, // the engine's settings (`diffConfig`)
      },
      "images": {
        "baseline": {
          "path": "../e2e/__image_snapshots__/home page renders_#0.png",
          "width": 1280,
          "height": 720,
        },
        "actual": {
          "path": "../e2e/__image_snapshots__/home page renders_#0.actual.png",
          "width": 1280,
          "height": 720,
        },
        "diff": {
          "path": "../e2e/__image_snapshots__/home page renders_#0.diff.png",
        },
      },
      "baselineWritten": false,
      "recordedAt": "2026-09-22T10:03:12.480Z",
      "target": {
        // only what differs from the run's `target`, plus the browser and viewport the test ran with
        "kind": "browser",
        "os": { "name": "linux" },
        "arch": "x64",
        "browser": {
          "name": "chrome",
          "version": "130.0.0.0",
          "family": "chromium",
          "headless": true,
        },
        "viewport": { "width": 1280, "height": 720 },
      },
      "extra": {
        "pixsame": {
          "options": {
            "imagesPath": "{spec_path}/__image_snapshots__",
            "createMissingImages": true,
            "updateImages": false,
            "forceDeviceScaleFactor": true,
            "screenshotConfig": {},
          },
        },
      },
      "renderer": {
        "backend": "native",
        "browser": "chrome",
        "browserVersion": "130.0.0.0",
      },
      "hashes": {
        "baseline": "3b7e…", // sha256 of the files listed in `images`, only for files that exist
        "actual": "9d21…",
        "diff": "c0ff…",
      },
      "message": "2310 pixels (2.31%) differ; the limit is 1%.",
    },
  ],
}
```

| `status`           | meaning                                                          | `images.actual.path` | `images.diff.path` |
| ------------------ | ---------------------------------------------------------------- | -------------------- | ------------------ |
| `passed`           | within threshold                                                 | `null`               | `null`             |
| `failed`           | above threshold, `.actual.png` and `.diff.png` kept for review   | path                 | path               |
| `missing-baseline` | no baseline and `createMissingImages: false`                     | path                 | `null`             |
| `created`          | no baseline, `.actual.png` became the baseline                   | `null`               | `null`             |
| `updated`          | baseline overwritten (`updateImages: true` or `'failures-only'`) | `null`               | `null`             |
| `approved`         | baseline replaced from the headed review UI ("Replace image")    | `null`               | `null`             |

Run-level fields:

| field                    | meaning                                                                                                                                                                                                                                                                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createdAt`, `updatedAt` | when the run started and when the file was last rewritten (ISO 8601)                                                                                                                                                                                                                                                               |
| `projectDir`             | where the directory of the manifest file is inside the repository (`/` separators, `""` for the repository root); absent outside a git checkout                                                                                                                                                                                    |
| `host`                   | the machine that ran the tests: `os.name` (`linux`, `darwin`, `win32`), `os.release` (kernel) and, in run mode, the human-readable `os.version`, plus `arch`                                                                                                                                                                       |
| `target`                 | what the screenshots are pictures of: `kind: "browser"`, the OS and architecture, the launched `browser` and the configured `viewport`                                                                                                                                                                                             |
| `tool`                   | what wrote the file: this plugin and its version; `config` holds every `pluginVisualRegression*` option from `expose`/`env`, prefix stripped, values as configured (CLI values stay strings)                                                                                                                                       |
| `ci`                     | detected from environment variables on GitHub Actions and GitLab CI; `{ "provider": null }` on other CI systems (only `CI` is set), `null` when not on CI. Only the listed keys are ever copied from the environment                                                                                                               |
| `runner`                 | what ran the tests: Cypress and its version, `baseUrl`, `configFile` and (in run mode only) `specs`, relative to the manifest file. What is Cypress-specific (`testingType`, `mode` of `run` or `open`, `specPattern`, `retries` and, for Cypress Cloud runs, `cloud.runUrl`, `group`, `tag`, `parallel`) is under `extra.cypress` |
| `summary`                | counts of the entries per status; `needsHuman` is `failed` + `missingBaseline`, so a consumer can decide without reading the entries                                                                                                                                                                                               |

Notes for consumers:

- All paths are relative to the directory of the manifest file and use `/` separators, so a manifest can be moved together with the files it points at; they start with `../` for files outside that directory (for the default location, `../../cypress/e2e/…`, normalized to `../e2e/…`). `projectDir` says where that directory is inside the repository, so a consumer that only has the manifest can turn a path into a repository path.
- `failed` and `missing-baseline` are the entries that need a human: copying `images.actual.path` over `images.baseline.path` approves them.
- `baselineWritten` tells whether the working tree changed for that screenshot, regardless of `status`.
- An entry whose comparison found differences carries `extra.pixsame.analysis` (unless `analysis` is off): a `label` (`content-change`, `moved`, `moved-and-changed`, `noise-like`, `size-change` or `cross-os`), a one-sentence `description`, the changed `regions` with their boxes, and a `bundleKey` that is equal for entries that changed in the same way. `bundle()` from `@pixsame/analysis` groups entries by it. When the baseline carries a layout snapshot of the page, `layout` lists the elements that moved (`moves`, in CSS pixels) and names what changed (`causes`, e.g. `added div.promo "Free shipping"`), and `facts` holds every change on its own, by element and by the style that changed (`button.checkout "Checkout": border-radius 8px → 4px`), twenty at most; the first ten are printed under the failure message and pinned as numbers on the images in the review overlay and in `npx pixsame review`: hover a number or its line in the list to see the element outlined. What has no place on the image is listed under "Other findings". Without one, `pixels` lists moves found from the pixels alone, and only when that answer is definite: a screenshot that does not show a clear move gets no claim about moves. When the baseline and the screenshot come from different operating systems and the layout shows only what that causes (another font, text sitting a little differently), the label is `cross-os`.
- Every entry states the `target` it was taken for (browser, OS, viewport), so entries from a matrix of machines can be told apart after concatenating several manifests; the run-level `target` is the default and an entry's own keys replace it. `extra.pixsame.options` on an entry is the resolved `matchImage` input (`imagesPath` keeps its tokens unexpanded); `comparison` is the result, with the limit as `maxDiffRatio` and the engine's settings (`diffConfig`) as `options`.
- `host` is where the test ran, `renderer` is where the pixels came from. Today every screenshot is taken by the browser Cypress drives, so `renderer.backend` is `native` and `renderer.browser` repeats `target.browser.name`. The field exists so that a renderer other than the local browser (a pinned Docker image, a hosted renderer) can identify itself with `rendererVersion` and `imageDigest`, and so that a run that had to fall back to the local browser can be flagged with `renderer.fallback: true`. Treat entries with different renderers as different baselines.
- `hashes` holds the sha256 of each file in `images` that exists on disk. Use it to skip re-uploading unchanged baselines, to check that an artifact matches the manifest, or to spot two entries that produced identical pixels.
- Mapping to a pull request: use `ci.repositoryName` and `ci.pullRequest.number`. On GitHub `pull_request` events `ci.commit` is the temporary merge commit, so anything that pushes to the PR branch must use `ci.pullRequest.headSha` / `headRef`. The workflow artifact is found via `ci.buildId` and `ci.runAttempt`.
- Reproducing a run: `npx cypress run --<runner.extra.cypress.testingType> --browser <target.browser.name> --config-file <runner.configFile> --spec <runner.specs joined with ,>` (the paths resolve against the manifest's directory), plus one `--expose "pluginVisualRegression<Key>=<value>"` per entry of `tool.config`. The manifest stores these as parts rather than a command string, so shell quoting and the package manager stay your choice.
- The file is rewritten after every comparison, so it is complete even when the run is aborted. When specs run in parallel on several machines, each machine writes its own manifest; `**/visual-regression-manifest{,.*}.json` (`MANIFEST_FILE_GLOB` in the package) finds all of them in an artifact, and `readManifestFiles` + `mergeManifests` from `visual-regression-manifest` turn them into one list with a later CI attempt winning over an earlier one.
- Only `runner.extra.cypress`, `tool.config` and `extra.pixsame` are Cypress-specific; the rest of the format is shared with every other writer. `specVersion` follows semver and its major is bumped on breaking changes to the format only; consumers ignore keys they do not know. Because the field names follow CTRF, `toCtrf` from the package turns a manifest into a [CTRF](https://ctrf.io) report for tooling that reads that format.
- The `Manifest*` types are re-exported from `@pixsame/cypress-plugin-visual-regression-diff/plugins` for convenience; they are the ones from `visual-regression-manifest`.

The manifest is on by default. To write it somewhere else (paths are resolved against the project root) or to turn it off, use the `pluginVisualRegressionManifestPath` key (`false` disables it, nothing else changes):

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionManifestPath=reports/visual-regression.json"
npx cypress run --expose "pluginVisualRegressionManifestPath=false"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionManifestPath=false"
```

When you run both e2e and component tests with a custom path, include the testing type in it yourself; the runs would otherwise overwrite each other's file.

## Configuration

Configure the plugin:

- by passing in configuration as an argument to `matchImage` command:

```ts
cy.matchImage({
  // screenshot configuration, passed directly to the the Cypress screenshot method: https://docs.cypress.io/api/cypress-api/screenshot-api#Arguments
  // default: { }
  screenshotConfig: {
    blackout: ['.element-to-be-blackouted'],
  },
  // pixelmatch options, see: https://www.npmjs.com/package/pixelmatch#pixelmatchimg1-img2-output-width-height-options
  // default: {} - pixelmatch defaults, notably includeAA: false (anti-aliased edge pixels are not counted as differences)
  diffConfig: {
    threshold: 0.01,
  },
  // whether to create missing baseline images automatically
  // default: true
  createMissingImages: false,
  // whether to update images automatically - useful for CI
  // - true: overwrite all baseline images without comparing (fastest)
  // - 'failures-only': compare first, update baseline only when diff exceeds threshold
  // - false: never update baseline images automatically
  // default: false
  updateImages: true,
  // directory path in which screenshot images will be stored
  // relative path are resolved against project root
  // absolute paths (both on unix and windows OS) supported
  // path separators will be normalised by the plugin depending on OS, you should always use / as path separator, e.g.: C:/my-directory/nested for windows-like drive notation
  // These variables can be used in the path:
  // - {spec_path} - relative path leading from project root to the current spec file directory (e.g. `/src/components/my-tested-component`); has to be a whole path segment
  // - {platform} - `{os}-{browser}`, e.g. `linux-chrome`, `darwin-electron`, `win32-firefox`
  // - {os} - Cypress.platform: `linux`, `darwin` or `win32`
  // - {browser} - the browser Cypress runs the spec in (Cypress.browser.name): `electron` unless `--browser` says otherwise, `chrome`, `firefox`, `edge`, ...
  // {platform}, {os} and {browser} can also be part of a segment (`shots-{platform}`); `matchAgainstPath` is never expanded
  // Use them to keep baselines of different OSes/browsers apart, see "Per-platform baselines" below
  // default: '{spec_path}/__image_snapshots__'
  imagesPath: 'this-might-be-your-custom/maybe-nested-directory',
  // maximum threshold above which the test should fail
  // default: 0.01
  maxDiffThreshold: 0.1,
  // describe what changed when a comparison finds differences, e.g. "One element moved down by 40 px. Changed: added div.promo "Free shipping"."
  // the sentence ends the failure message, shows in the review carousel and is recorded in the run manifest
  // it never changes whether the comparison passes
  // to name the elements, the plugin stores a snapshot of the page's layout (element boxes, text, a hash of each look; 6 to 40 KB)
  // inside every baseline PNG. It covers viewport captures, full-page captures of a page that fits the window and elements that fit it;
  // taller captures are stitched by Cypress and keep the pixel-only analysis
  // a baseline made before that keeps working and gets its snapshot the next time `updateImages` replaces it
  // a run tells you once when it meets one, and the review carousel shows a line about it; `npx pixsame baselines --update` adds the snapshots
  // default: true
  analysis: false,
  // forces scale factor to be set as value "1"
  // helps with screenshots being scaled 2x on high-density screens like Mac Retina
  // default: true
  forceDeviceScaleFactor: false,
  // applies the deterministic rendering preset, see "Reducing cross-OS rendering noise" below
  // per call it only controls the CSS injected into the page for the screenshot (caret, animations, scrollbars);
  // the browser switches are process-wide and follow the global pluginVisualRegressionDeterministicRendering option
  // default: true
  deterministicRendering: false,
  // title used for naming the image file
  // default: Cypress.currentTest.titlePath (your test title)
  title: `${Cypress.currentTest.titlePath.join(' ')} (${Cypress.browser.displayName})`,
  // pass a path to custom image that should be used for comparison
  // instead of checking against the image from previous run
  // default: undefined
  matchAgainstPath: '/path/to/reference-image.png',
});
```

- via [global expose configuration](https://on.cypress.io/expose) (Cypress 15.10+). Configuration key names are the same as the keys of the configuration object above, but with added `pluginVisualRegression` prefix, e.g.:

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionUpdateImages=true,pluginVisualRegressionDiffConfig={\"threshold\":0.01}"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionUpdateImages=true,pluginVisualRegressionDiffConfig={\"threshold\":0.01}"
```

Pass several options in one flag, separated by commas. When `--expose` (or `--env`) is repeated, Cypress keeps only the last occurrence.

```ts
// cypress.config.ts (Cypress 15.10+)
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionUpdateImages: true,
    pluginVisualRegressionDiffConfig: { threshold: 0.01 },
  },
});
```

```ts
// cypress.config.ts (Cypress <15.10, deprecated in newer versions)
import { defineConfig } from 'cypress';

export default defineConfig({
  env: {
    pluginVisualRegressionUpdateImages: true,
    pluginVisualRegressionDiffConfig: { threshold: 0.01 },
  },
});
```

For more ways of setting expose variables [take a look here](https://on.cypress.io/expose).

## Per-platform baselines

Chrome hands text rasterization to the operating system, so the same page never renders byte-for-byte identically on macOS, Linux and Windows, and browsers differ from each other on top of that. A baseline recorded on a developer's Mac therefore rarely matches the screenshot a Linux CI job takes of the same page. `imagesPath` understands three tokens that keep the baselines of different platforms apart instead of letting them overwrite each other:

| token        | expands to                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `{os}`       | `Cypress.platform`: `linux`, `darwin` or `win32`                                                                                            |
| `{browser}`  | `Cypress.browser.name`, the browser Cypress runs the spec in: `electron` unless you pass `--browser`, else `chrome`, `firefox`, `edge`, ... |
| `{platform}` | `{os}-{browser}`, e.g. `linux-chrome`, `darwin-electron`                                                                                    |

Every screenshot is taken by the browser Cypress drives, so `{browser}` is that browser; `cypress run` without `--browser` uses Electron, which is why the folder is `darwin-electron` and not `darwin-chrome` unless CI passes `--browser chrome`.

They are opt-in: the default `imagesPath` stays `{spec_path}/__image_snapshots__`, a single set of baselines for everyone. That is the right layout when every run happens on the same OS and browser (for instance inside a container, see the FAQ) or when the remaining drift stays under your `maxDiffThreshold`. To split by platform, add the token globally:

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{platform}"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{platform}"
```

```ts
// cypress.config.ts (Cypress 15.10+; use `env` instead of `expose` on Cypress <15.10)
export default defineConfig({
  expose: {
    pluginVisualRegressionImagesPath:
      '{spec_path}/__image_snapshots__/{platform}',
  },
});
```

```
cypress/e2e/__image_snapshots__/
├── darwin-electron/   # what `cypress open` writes on a Mac
│   └── home page renders_#0.png
└── linux-chrome/      # what your CI job writes
    └── home page renders_#0.png
```

Things to decide once you split:

- **Which baselines to commit.** Most teams commit only the CI platform and keep local ones out of git, so every developer gets their own set without polluting the repository:

  ```gitignore
  # ignore every platform folder except the one CI produces
  **/__image_snapshots__/*/
  !**/__image_snapshots__/linux-chrome/
  ```

  New CI baselines then need to be produced on CI and committed from there (or approved from a PR, see [Run manifest](#run-manifest-ci-integration)).

- **Splitting only by browser or only by OS.** Use `{browser}` or `{os}` on their own, e.g. `{spec_path}/__image_snapshots__/{browser}`.

- **Cleanup deletes the other platforms' baselines.** `pluginVisualRegressionCleanupUnusedImages` globs the whole project for plugin-made PNGs and knows nothing about platforms: a run on `darwin-electron` treats every file under `linux-chrome/` as unused and deletes it. Keep it off on machines that hold more than one platform's folder (a developer's checkout with committed CI baselines is exactly that) and enable it only where a single platform's baselines live, typically the CI job that produces them. If it does bite, the deleted folders come back with `git checkout -- <folder>`.

Where this is heading: the plan for [#212](https://github.com/FRSOURCE/cypress-plugin-visual-regression-diff/issues/212) is a renderer that produces the pixels in a pinned Docker image no matter where Cypress runs, so local and CI images stop drifting by construction. `{browser}` then names the renderer's browser rather than the one Cypress drives, and `{platform}` remains useful for keeping several rendered browsers apart rather than for local-vs-CI drift. The manifest already records both sides: `platform` is where the test ran, `renderer` is where the pixels came from.

## Batch Review Mode

Batch Review Mode is **enabled by default**. It lets you run a full test suite without stopping on the first visual diff failure. Instead, all failing snapshots are collected and presented in an interactive review UI after the tests complete, so you can approve or skip changes in bulk.

### Additions in headed mode (non-CI environments)

A floating action button (FAB) appears in the bottom-right corner of the Cypress test runner. As tests run:

- Whenever a `matchImage()` call exceeds the diff threshold, the counter badge on the FAB increments instead of immediately throwing an error.
- Once all tests finish, an error is thrown with the total count of failures.
- Clicking the FAB opens a carousel where you can review each failing snapshot side-by-side (new vs. old) and either **replace** the baseline or **skip** the change.

![Batch Review Mode demo](https://raw.githubusercontent.com/pixsame/pixsame/main/assets/batch-review-mode.gif)

> Note: Before version 2 of `@pixsame/cypress-plugin-visual-regression-diff` Batch Review Mode was opt-in. See the [migration guide](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#4x---5x) if you upgrade from 4.x.

### How to disable

Batch Review Mode is a global option (it cannot be passed to `matchImage` directly). To go back to failing `matchImage()` immediately on the first mismatch, set the `pluginVisualRegressionBatchReviewMode` key to `false`:

```bash
# Cypress 15.10+
npx cypress open --expose "pluginVisualRegressionBatchReviewMode=false"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress open --env "pluginVisualRegressionBatchReviewMode=false"
```

```ts
// cypress.config.ts (Cypress 15.10+)
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionBatchReviewMode: false,
  },
});
```

```ts
// cypress.config.ts (Cypress <15.10, deprecated in newer versions)
import { defineConfig } from 'cypress';

export default defineConfig({
  env: {
    pluginVisualRegressionBatchReviewMode: false,
  },
});
```

### Reviewing passing images

Images that differ from the baseline but stay within `maxDiffThreshold` do not fail the test, yet they are still collected. The carousel has a **Show passing** checkbox that lets you browse them (each is marked with a `passed` badge) and replace their baseline too, e.g. to get rid of small accumulated drift.

The checkbox is unchecked by default. Use the `pluginVisualRegressionBatchReviewModeShowPassingImages` key to make it checked by default:

```bash
# Cypress 15.10+
npx cypress open --expose "pluginVisualRegressionBatchReviewModeShowPassingImages=true"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress open --env "pluginVisualRegressionBatchReviewModeShowPassingImages=true"
```

```ts
// cypress.config.ts (Cypress 15.10+)
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionBatchReviewModeShowPassingImages: true,
  },
});
```

Toggling the checkbox in the runner is remembered in the browser's local storage and takes precedence over the configured value on subsequent runs.

## Reducing cross-OS rendering noise

Browsers hand text rasterisation to the operating system (CoreText on macOS, DirectWrite on Windows, FreeType on Linux), so the same page never renders byte-for-byte identical on a developer's laptop and a Linux CI runner. The plugin cannot make that go away entirely, but the `deterministicRendering` preset (enabled by default) removes the part of the noise that lives inside the browser:

- **Chrome, Chromium, Edge** are launched with `--font-render-hinting=none --disable-font-subpixel-positioning --disable-lcd-text --force-color-profile=srgb --disable-gpu` (text without OS hinting and subpixel tricks, no colour management, CPU rasterisation), plus `--hide-scrollbars` in headless mode. The list is exported as `DETERMINISTIC_RENDERING_CHROMIUM_ARGS` from `@pixsame/cypress-plugin-visual-regression-diff/constants`.
- **Firefox** gets the `gfx.webrender.software` preference (CPU rendering). Firefox has no cross-platform switch for font hinting, so text may still differ between operating systems.
- **Every browser**: for the duration of a `matchImage` screenshot a `<style>` element is injected into the tested page that hides the text caret, disables CSS transitions, animations and smooth scrolling, and hides scrollbars. It is removed right after the screenshot.
- The comparison runs `pixelmatch` with `includeAA: false`, so anti-aliased edge pixels are detected and not counted as differences.

What the preset does not solve: different font files and fallbacks per OS (the classic Arial vs. Liberation Sans case), emoji fonts, WebKit and Firefox text rasterisation, and images drawn by WebGL. For those, keep one baseline per platform (see the `title` and `imagesPath` options and the FAQ entry about browser names) or generate your baselines in the same environment your CI uses.

**Electron** ignores switches set by plugins. Pass them through the environment instead:

```bash
ELECTRON_EXTRA_LAUNCH_ARGS="--font-render-hinting=none --disable-font-subpixel-positioning --disable-lcd-text --force-color-profile=srgb --disable-gpu --hide-scrollbars" npx cypress run
```

**WebGL**: `--disable-gpu` may leave pages that depend on WebGL without a rendering context. Either disable the preset or add `--use-gl=angle --use-angle=swiftshader` (recent Chrome also wants `--enable-unsafe-swiftshader`) in your own `before:browser:launch` handler, composed with the plugin's one via [`cypress-on-fix`](https://github.com/bahmutov/cypress-on-fix).

**Screenshot hooks**: the plugin passes its own `onBeforeScreenshot` and `onAfterScreenshot` to every screenshot it takes. Hooks given via `screenshotConfig` are still called; hooks set globally with `Cypress.Screenshot.defaults()` are not.

To turn the preset off globally (browser switches and CSS):

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionDeterministicRendering=false"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionDeterministicRendering=false"
```

```ts
// cypress.config.ts (Cypress 15.10+)
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionDeterministicRendering: false,
  },
});
```

To keep the browser switches but skip the CSS for a single screenshot (e.g. when an animation's end state is what you want to capture):

```ts
cy.matchImage({ deterministicRendering: false });
```

## FAQ

<details><summary>Why screenshots doesn't conform to the `viewport` set in my Cypress configuration?</summary>

Screenshots in Cypress do not scale to the viewport size by default. You can change this behavior:

- globally, by changing default screenshot configuration: <code>Cypress.Screenshot.defaults({ capture: 'viewport' });</code>
- locally, by passing screenshot configuration directly to the <code>.matchImage</code> command: <code>cy.matchImage({ screenshotConfig: { capture: 'viewport' } });</code>

</details>

<details><summary>I've upgraded version of this plugin and all on my baseline images has been automatically updated. Why?</summary>

Sometimes we need to do a breaking change in image comparison or image generation algorithms. To provide you with the easiest upgrade path - the plugin updates your baseline images automatically. Just commit them to your repository after the plugin upgrade and you are good to go!

</details>

<details><summary>Screenshots look different between <code>cypress run</code> and <code>cypress open</code>. How do I fix it?</summary>

This is typically caused by device pixel ratio differences between headless and headed modes. Use the `forceDeviceScaleFactor` option to normalize the scale factor to `1`:

```ts
cy.matchImage({ forceDeviceScaleFactor: true });
```

Or set it globally via expose variable:

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionForceDeviceScaleFactor=true"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionForceDeviceScaleFactor=true"
```

For persistent viewport size differences, consider setting the browser window size explicitly in `setupNodeEvents` (compose it with the plugin's own `before:browser:launch` handler via [`cypress-on-fix`](https://github.com/bahmutov/cypress-on-fix)):

```ts
on('before:browser:launch', (browser, launchOptions) => {
  if (browser.family === 'chromium' && browser.isHeadless) {
    launchOptions.args.push('--window-size=1280,720');
  }
  return launchOptions;
});
```

If the two runs happen on different operating systems (a macOS laptop vs. a Linux CI runner), the remaining differences come from font rendering. See [Reducing cross-OS rendering noise](#reducing-cross-os-rendering-noise).
If the difference is between your OS and Linux CI rather than between headless and headed mode, see [How do I keep local baselines identical to Linux CI?](#how-do-i-keep-local-baselines-identical-to-linux-ci-and-review-them-in-cypress-open) below.

</details>

<details><summary>How do I keep local baselines identical to Linux CI (and review them in <code>cypress open</code>)?</summary>

You can't make macOS or Windows render text exactly like Linux does, but you can render on Linux locally. This repository ships a [dev container reference](https://github.com/FRSOURCE/cypress-plugin-visual-regression-diff/blob/main/.devcontainer/README.md): a `cypress/browsers` image with a lightweight desktop and noVNC, so `cypress open` runs inside Linux and you review and approve diffs in the plugin's UI through your browser. Copy the `.devcontainer` folder into your project, adjust the `postCreateCommand`, and keep the Linux baselines apart from native ones with a per-platform `imagesPath` (the `{platform}` token where available, otherwise the browser-name recipe below). The doc also explains fonts, Apple Silicon, how to run CI in the same image for byte-identical results, and how this relates to the planned renderer sidecar that keeps Cypress native while rendering the pixels in a pinned container.

</details>

<details><summary>How do I use this plugin alongside other Cypress plugins that also register <code>setupNodeEvents</code> events?</summary>

Cypress only supports a single handler per event. If multiple plugins register the same event (e.g. `after:screenshot`), only the last one will be called. To compose multiple plugins safely, use [`cypress-on-fix`](https://github.com/bahmutov/cypress-on-fix):

```ts
import { defineConfig } from 'cypress';
import { initPlugin as initVisualRegressionPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';
import fix from 'cypress-on-fix';

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      const fixedOn = fix(on);
      initVisualRegressionPlugin(fixedOn, config);
      // register other plugins using fixedOn here
    },
  },
});
```

</details>

<details><summary>How do I integrate with mochawesome or other reporters that embed screenshot images?</summary>

The plugin stores baseline images outside the default `cypress/screenshots/` directory. Some reporters (like `cypress-mochawesome-reporter`) expect screenshots to be in that folder.

Use the `processImgPath` task hook to control where the screenshot file is placed. Override it in `setupNodeEvents` after calling `initPlugin`:

```ts
setupNodeEvents(on, config) {
  initVisualRegressionPlugin(on, config);

  // Override the path processor to keep screenshots accessible to the reporter
  on('task', {
    'cp-visual-regression-diff-processImgPath': ({ path }: { path: string }) => {
      // return a new path, or the same path to keep default behavior
      return path;
    },
  });
}
```

</details>

<details><summary>How to fail on any visual difference, no matter how small?</summary>

Set `maxDiffThreshold` to `0`:

```ts
cy.matchImage({ maxDiffThreshold: 0 });
```

Or globally via an expose variable:

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionMaxDiffThreshold=0"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionMaxDiffThreshold=0"
```

</details>

<details><summary>Why is the actual screenshot deleted after a successful image comparison?</summary>

When images match, the `.actual.png` file is temporary and gets cleaned up after the comparison. Only the baseline image (no suffix) is kept. This avoids storing redundant files.

When images do not match, the `.actual.png` file is kept and carries the same plugin metadata as a baseline image. You can safely rename or copy it over the baseline (e.g. in a CI job that opens a PR with updated baselines) - the plugin will treat it as an up-to-date baseline and won't rewrite it on the next run.

If you need actual screenshots to stay accessible for a reporter (e.g. `cypress-mochawesome-reporter`), use the `processImgPath` task hook to control where screenshots are stored. See [How do I integrate with mochawesome or other reporters that embed screenshot images?](#how-do-i-integrate-with-mochawesome-or-other-reporters-that-embed-screenshot-images)

</details>

<details><summary>How to remove spaces from screenshot filenames?</summary>

Screenshot filenames are derived from Cypress test titles, which may contain spaces. To use a filename without spaces, pass a custom `title` option to each `matchImage` call:

```ts
cy.matchImage({ title: 'my-screenshot-without-spaces' });
```

To apply this globally for all `matchImage` calls, override the command in your support file (`cypress/support/commands.ts`):

```ts
Cypress.Commands.overwrite('matchImage', (originalFn, subject, options = {}) =>
  originalFn(subject, {
    title: Cypress.currentTest.titlePath.join(' ').replace(/\s+/g, '-'),
    ...options,
  }),
);
```

</details>

<details><summary>How to include the browser name in image filenames (for cross-browser testing)?</summary>

Use the `{browser}` token in `imagesPath`; it expands to the name of the browser that rendered the screenshot (`chrome`, `firefox`, `electron`, ...):

```ts
cy.matchImage({ imagesPath: '{spec_path}/__image_snapshots__/{browser}' });
```

Or globally:

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{browser}"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{browser}"
```

This creates separate image directories per browser (`__image_snapshots__/chrome/`, `__image_snapshots__/firefox/`). See [Per-platform baselines](#per-platform-baselines) for `{platform}` and `{os}`, which also split by operating system, for which folders to commit, and for why `pluginVisualRegressionCleanupUnusedImages` must stay off on a machine that holds more than one browser's folder (it would delete the other browsers' baselines).

</details>

<details><summary>How to generate an HTML report showing baseline, diff, and actual images?</summary>

The plugin provides a built-in visual comparison overlay in the Cypress UI: clicking "See comparison" on a failed test shows the baseline, diff, and actual images side by side.

For CI or sharable HTML reports, integrate with a reporter such as [`cypress-mochawesome-reporter`](https://www.npmjs.com/package/cypress-mochawesome-reporter). See [How do I integrate with mochawesome or other reporters that embed screenshot images?](#how-do-i-integrate-with-mochawesome-or-other-reporters-that-embed-screenshot-images) for setup details.

</details>

## Migrating from `@frsource/cypress-plugin-visual-regression-diff`

This plugin used to be published as `@frsource/cypress-plugin-visual-regression-diff`. It now lives in the [pixsame](https://github.com/pixsame) organization and is published as `@pixsame/cypress-plugin-visual-regression-diff`. New installs can skip this section and go to [Getting started](#getting-started).

From 4.x, only the name changes. `@pixsame` 1.0.0 is the code of `@frsource` 4.3.0, so your baseline images, configuration and `cy.*` commands keep working as they are. From 3.x or older, the move also includes the upgrade to 4.x, covered in [From 3.x or older](#from-3x-or-older).

The `@frsource` package ships a command that does the migration. It renames the dependency in every `package.json` below the current directory, updates imports and type references in your config and support files, and reinstalls with the package manager it finds:

```bash
npx @frsource/cypress-plugin-visual-regression-diff@latest migrate
```

Keep the `@latest`. Without it `npx` runs the copy installed in your project, and versions before 4.3 have no `migrate` command.

It lists the files it would change and asks before writing anything. Pass `--dry-run` to only see the list, `--yes` to skip the question (required in CI) and `--no-install` to skip the install step.

### From 3.x or older

Moving from 3.x also means taking the 4.x upgrade, which changed four things:

- 4.0 names baseline files `name_#0.png`, where 3.x wrote `name #0.png`. The command renames every image that 3.x wrote under the old name, wherever it is in the project, along with the `.actual` and `.diff` files next to it. It does not touch images the plugin did not write. If the new name is already taken, it leaves the file alone and lists it.
- 4.0 removed `imagesDir`. The command lists the places that use it, and you edit those yourself: `imagesDir: 'snaps'` becomes `imagesPath: '{spec_path}/snaps'` (as a plugin option: `pluginVisualRegressionImagesPath`).
- 4.0 needs Cypress 13 or newer. If the Cypress you have installed, or the range in your `package.json`, is older, the command stops before writing anything.
- On Cypress 15.10 or newer, 4.1 reads plugin options from `expose`, no longer from `env`. If you upgrade Cypress that far, move every `pluginVisualRegression*` key from `env`, `cypress.env.json` and `--env` to `expose`, or the plugin ignores them. The command lists the lines that set such keys. The [migration guide](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#40x---41x) has the details.

Run it with `--dry-run` first to see the renames. After the upgrade, the first passing run writes every baseline again in the 4.x format, so expect all of them to show as modified in git.

If you already renamed the package by hand, you can still run the command: it renames the baselines that 3.x left behind.

### By hand

Swap the package and replace the name in your imports:

```bash
npm uninstall @frsource/cypress-plugin-visual-regression-diff
npm install --save-dev @pixsame/cypress-plugin-visual-regression-diff
```

```diff
-import '@frsource/cypress-plugin-visual-regression-diff';
+import '@pixsame/cypress-plugin-visual-regression-diff';
-import { initPlugin } from '@frsource/cypress-plugin-visual-regression-diff/plugins';
+import { initPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';
```

If you list the package in `compilerOptions.types` of a `tsconfig.json`, rename it there too. From 3.x or older, make the four changes above by hand as well.

## Commercial support

The plugin is free and MIT-licensed, and it stays that way. It's also maintained by one person in his spare time, so if your team needs more than best-effort answers on the issue tracker, here's what I offer:

- **Setup and migration, fixed price.** I get the plugin (or its GitHub App) running in your CI, sort out the "works on my Mac, fails on Linux" baselines, and hand over a short write-up. Usually one to two days.
- **Priority support, monthly.** A private channel, a response within one business day, and your issues at the top of the pile. Covers the plugin, the manifest tooling and the GitHub App.
- **Feature work and consulting, hourly.** A missing option, an adapter for your runner, or just an hour to look at why your screenshots drift.

Write to [pixsame@frsource.org](mailto:pixsame@frsource.org) with a sentence about your setup and I'll reply with a quote. If you only want to say thanks, the Sponsor button at the top of this repository does that (GitHub Sponsors, Patreon or Buy Me a Coffee), and every sponsor is listed in the release notes.

Security problems have their own path: see [SECURITY.md](https://github.com/pixsame/pixsame/blob/main/SECURITY.md).

## Questions

Don’t hesitate to ask a question directly on the [discussions board](https://github.com/pixsame/pixsame/discussions)!

## Changelog

Changes for every release are documented in the [release notes](https://github.com/pixsame/pixsame/releases) and [CHANGELOG files of every package](https://github.com/pixsame/pixsame/tree/main/packages).

## License

[MIT](https://opensource.org/licenses/MIT)

Copyright (c) 2021-present, Jakub FRS Freisler, [FRSOURCE](https://www.frsource.org/)

<p align="center">
<a href="https://www.frsource.org/" title="Click to visit FRSOURCE page!">
<img src="https://www.frsource.org/logo.jpg" alt="FRSOURCE logo" height="60px"/>
</a>
</p>
