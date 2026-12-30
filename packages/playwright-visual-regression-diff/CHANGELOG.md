# Changelog

## [1.0.0](https://github.com/pixsame/pixsame/compare/@pixsame/playwright-visual-regression-diff-v0.1.0...@pixsame/playwright-visual-regression-diff-v1.0.0) (2026-12-30)


### Bug Fixes

* **ci:** stop prettier from checking release-please changelogs ([#511](https://github.com/pixsame/pixsame/issues/511)) ([e776e8b](https://github.com/pixsame/pixsame/commit/e776e8b6ffd36b75537a96b67d4750fcc0e98dd0))
* **deps:** use the stable 1.0.0 of visual-regression-compare and visual-regression-manifest ([#536](https://github.com/pixsame/pixsame/issues/536)) ([172d60f](https://github.com/pixsame/pixsame/commit/172d60fd2bfb6b30752f4c67823c05eaae10a380))

## 0.1.0 (2026-12-26)


### ⚠ BREAKING CHANGES

* **manifest:** the run manifest has the spec 1.0.0-beta.3 shape; consumers of the old `platform`, `projectRoot`, `options` and `viewport` fields must read `host`, `target`, `tool.config` and manifest-relative paths instead.

### Features

* **analysis:** say when two screenshots come from different systems, and snapshot large pages faster ([#482](https://github.com/pixsame/pixsame/issues/482)) ([3a82887](https://github.com/pixsame/pixsame/commit/3a82887cd8f8bf3fb769b395790e3808f3c16fbf))
* **cli:** add the `pixsame` command line, with `pixsame baselines --update` to [give old baselines their layout](https://pixsame.com/docs/getting-started/old-baselines) and `pixsame review` to look at failed comparisons and replace baselines ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))
* describe moves from a layout snapshot of the page, stored in the baseline PNG. Baselines saved before this have no layout and only get one when replaced: [give old baselines their layout](https://pixsame.com/docs/getting-started/old-baselines) ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))
* **manifest:** write and read run manifests in the spec 1.0.0-beta.3 shape ([#499](https://github.com/pixsame/pixsame/issues/499)) ([ecf44e5](https://github.com/pixsame/pixsame/commit/ecf44e595d2ebbb3dcac30e174ff30ae2e26319d))
* **playwright:** attach failures in the names Playwright's image viewer groups, and a copyable `npx pixsame review` ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))
* **playwright:** compare through visual-regression-compare ([#468](https://github.com/pixsame/pixsame/issues/468)) ([ad1eefe](https://github.com/pixsame/pixsame/commit/ad1eefea6f1b423cebbb91e9f122826fa53e18d9))
* say what changed when a screenshot comparison fails ([#475](https://github.com/pixsame/pixsame/issues/475)) ([15c934b](https://github.com/pixsame/pixsame/commit/15c934ba22f0818b6aa07ec9669bd69e14029ba2))
* say what changed, for coding agents (`pixsame snap`) and on failed comparisons (pins) ([#486](https://github.com/pixsame/pixsame/issues/486)) ([8596a43](https://github.com/pixsame/pixsame/commit/8596a43c512a2cbb9400e8626a1b5461d9df1631))
* tell once per run, and in the UI, when a baseline has no page layout ([how to fix](https://pixsame.com/docs/getting-started/old-baselines)) ([25b0fb7](https://github.com/pixsame/pixsame/commit/25b0fb76aa433453ba6132ba928c8dc282ad8122))


### Bug Fixes

* **cypress:** shorten file names of very long titles ([#509](https://github.com/pixsame/pixsame/issues/509)) ([8fa3e85](https://github.com/pixsame/pixsame/commit/8fa3e8508c2f86040c3c16b8bfa63cb97358ea69))
* **deps:** update all minor dependency bump ([#490](https://github.com/pixsame/pixsame/issues/490)) ([695a75c](https://github.com/pixsame/pixsame/commit/695a75c5355a0f6c8accb109157a3a4ae6da896e))
* **deps:** update all minor dependency bump ([#504](https://github.com/pixsame/pixsame/issues/504)) ([73d8b91](https://github.com/pixsame/pixsame/commit/73d8b913e7c7e2498a8f89910e87be092a1e8d68))
* **deps:** update all non-major dependency bump ([#489](https://github.com/pixsame/pixsame/issues/489)) ([c879df3](https://github.com/pixsame/pixsame/commit/c879df3274e1a44d974599efd37dde570cdfb71c))
* **playwright:** record the container as the manifest target of a remote browser ([#505](https://github.com/pixsame/pixsame/issues/505)) ([f1d6242](https://github.com/pixsame/pixsame/commit/f1d624202d7896d00d2fbcb69d06e17ed41906d5))
