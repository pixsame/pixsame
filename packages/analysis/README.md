<p align="center">
  <a href="https://pixsame.com">
    <img src="https://raw.githubusercontent.com/pixsame/pixsame/main/assets/pixsame/pixsame-lockup-adaptive.svg" alt="pixsame logo" height="84">
  </a>
</p>

<h1 align="center">@pixsame/analysis</h1>

<p align="center">Says what changed in a failed screenshot comparison, in plain words. No model, no network, no dependencies.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@pixsame/analysis"><img src="https://img.shields.io/npm/v/@pixsame/analysis.svg" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@pixsame/analysis"><img src="https://img.shields.io/npm/dm/@pixsame/analysis.svg" alt="npm downloads"></a>
  <a href="https://github.com/pixsame/pixsame/actions/workflows/ci.yml"><img src="https://github.com/pixsame/pixsame/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="https://github.com/pixsame/pixsame/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@pixsame/analysis.svg" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://pixsame.com/docs/reference/manifest">Docs</a> ·
  <a href="#install">Install</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="https://github.com/pixsame/pixsame/issues">Issues</a> ·
  <a href="https://github.com/pixsame/pixsame/discussions">Discussions</a>
</p>

```text
One element moved down by 40 px. Changed: added div.promo "Free shipping".
```

A pixel diff gives you one number. This package turns the same comparison into something a person or an agent can act on. It lists the changed areas, each with its box and pixel count, and says whether content moved and by how much: "Content moved down by 12 px." from the pixels alone, or a sentence that names the element when it has a snapshot of the page's layout. It also says whether the difference looks like rendering noise, describes it in one sentence, and gives a key that is equal for screenshots that changed in the same way, so one change in 14 screenshots is one thing to decide.

It never decides whether a comparison passes. The [Cypress](https://www.npmjs.com/package/@pixsame/cypress-plugin-visual-regression-diff), [Playwright](https://www.npmjs.com/package/@pixsame/playwright-visual-regression-diff) and [Vitest](https://www.npmjs.com/package/@pixsame/vitest-visual-regression-diff) packages use it out of the box and record the result in the run manifest under `extra.pixsame.analysis`. This package is for building your own adapter or tooling.

## Install

```bash
npm i @pixsame/analysis
```

Needs Node.js >= 20.9.

## Quick start

```ts
import { analyze } from '@pixsame/analysis';

// baseline and actual: { width, height, data } with 8-bit RGBA data, the same size
// mask: Uint8Array with 1 for every pixel your comparison counted as different
const analysis = analyze({ baseline, actual, mask });

analysis.label; // 'content-change' | 'moved' | 'moved-and-changed' | 'noise-like' | 'size-change' | 'cross-os'
analysis.description; // 'One area changed: 220x40 px at x=40, y=120.'
analysis.regions; // [{ x, y, width, height, area, fillRatio, kind, hash }]
analysis.bundleKey; // equal for entries that changed in the same way
```

With pixelmatch, `maskFromPixelmatchDiff(diffImage, pixelmatchOptions)` reads the mask back from the diff image it drew.

Group the entries of a run manifest:

```ts
import { bundle } from '@pixsame/analysis';

for (const { description, entries } of bundle(manifest.entries)) {
  console.log(`${description} (${entries.length} screenshots)`);
}
```

## How it decides

| Label               | When                                                                                         |
| ------------------- | -------------------------------------------------------------------------------------------- |
| `moved`             | The move explains every differing pixel.                                                     |
| `moved-and-changed` | A move explains most differing pixels and something else changed too.                        |
| `size-change`       | The two images had different sizes and no move explains the difference.                      |
| `cross-os`          | The images came from different operating systems and the layout shows only what that causes. |
| `noise-like`        | The differing pixels sit in specks of at most 4 px, or are thinly scattered.                 |
| `content-change`    | Anything else.                                                                               |

Differing pixels closer than 8 px form one area, so a changed word is one area, not one per letter. Moves found from pixels alone are only reported when the answer is definite.

<details>
<summary>With a layout snapshot of the page</summary>

Pixels alone miss most moves: a picture that moves is redrawn a colour step off. If your adapter also takes a snapshot of the page's layout with each screenshot, the analysis matches elements between the two snapshots, names what moved and lists style changes by element:

```ts
import {
  readLayout,
  snapshotLayout,
  withAnalysis,
  writeLayout,
} from '@pixsame/analysis';

const raw = await page.evaluate(snapshotLayout, {
  origin: [0, 0],
  area: [size.width, size.height],
});
const stamped = writeLayout(png, { env, size, scale, ...raw }); // stored inside the PNG

await withAnalysis(() => comparer.compare(input), {
  layout: { baseline: readLayout(baselinePng)!, actual: layout },
});
```

The layout is stored in an `iTXt` chunk of the PNG (6 to 40 KB for a real page). The chunk's keyword carries the analysis version, `pixsame-layout-v4`, so a baseline made by another version is recognised. Large pages, style values and screenshots from different systems are covered in the [docs](https://pixsame.com/docs/reference/manifest).

</details>

## Use it in your own `visual-regression-compare` adapter

```ts
import {
  analysisPlugin,
  captureComparison,
  withAnalysis,
} from '@pixsame/analysis';

// 1. register the plugin: createComparer({ ..., plugins: [analysisPlugin()] })
// 2. in your pixelmatch engine, after pixelmatch ran:
//      captureComparison(baseline, actual, { width, height, data: diff }, options);
// 3. wrap each call: await withAnalysis(() => comparer.compare(input));
```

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
