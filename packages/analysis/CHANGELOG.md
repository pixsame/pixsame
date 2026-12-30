# Changelog

## [1.0.0](https://github.com/pixsame/pixsame/compare/@pixsame/analysis-v0.1.0...@pixsame/analysis-v1.0.0) (2026-12-30)


### Bug Fixes

* **analysis:** cut element text in failure messages at a word boundary with an ellipsis ([#528](https://github.com/pixsame/pixsame/issues/528)) ([b2b816a](https://github.com/pixsame/pixsame/commit/b2b816a2b215abf0379a8fe3defd03b41499ed1e))

## 0.1.0 (2026-12-25)


### Features

* **analysis:** say when two screenshots come from different systems, and snapshot large pages faster ([#482](https://github.com/pixsame/pixsame/issues/482)) ([3a82887](https://github.com/pixsame/pixsame/commit/3a82887cd8f8bf3fb769b395790e3808f3c16fbf))
* **cli:** add the `pixsame` command line, with `pixsame baselines --update` to [give old baselines their layout](https://pixsame.com/docs/getting-started/old-baselines) and `pixsame review` to look at failed comparisons and replace baselines ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))
* describe moves from a layout snapshot of the page, stored in the baseline PNG. Baselines saved before this have no layout and only get one when replaced: [give old baselines their layout](https://pixsame.com/docs/getting-started/old-baselines) ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))
* **playwright:** attach failures in the names Playwright's image viewer groups, and a copyable `npx pixsame review` ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))
* say what changed when a screenshot comparison fails ([#475](https://github.com/pixsame/pixsame/issues/475)) ([15c934b](https://github.com/pixsame/pixsame/commit/15c934ba22f0818b6aa07ec9669bd69e14029ba2))
* say what changed, for coding agents (`pixsame snap`) and on failed comparisons (pins) ([#486](https://github.com/pixsame/pixsame/issues/486)) ([8596a43](https://github.com/pixsame/pixsame/commit/8596a43c512a2cbb9400e8626a1b5461d9df1631))
* tell once per run, and in the UI, when a baseline has no page layout ([how to fix](https://pixsame.com/docs/getting-started/old-baselines)) ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))


### Bug Fixes

* **analysis:** search retina screenshots for moves at a reduced size ([#481](https://github.com/pixsame/pixsame/issues/481)) ([4e8683b](https://github.com/pixsame/pixsame/commit/4e8683b7152bdf68c825c4bc2636c2e184ed52ab))
* **cypress:** shorten file names of very long titles ([#509](https://github.com/pixsame/pixsame/issues/509)) ([8fa3e85](https://github.com/pixsame/pixsame/commit/8fa3e8508c2f86040c3c16b8bfa63cb97358ea69))
* **deps:** update all minor dependency bump ([#490](https://github.com/pixsame/pixsame/issues/490)) ([695a75c](https://github.com/pixsame/pixsame/commit/695a75c5355a0f6c8accb109157a3a4ae6da896e))
