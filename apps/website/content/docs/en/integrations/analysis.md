---
title: Analysis package
description: '`@pixsame/analysis`: says what changed in a failed screenshot comparison, in plain words, with no model and no network.'
order: 6
---

# Analysis package

`@pixsame/analysis` says what changed in a failed screenshot comparison. It reports the changed areas and layout shifts, whether the difference looks like rendering noise, a one-sentence summary, and a key that groups the same change across screenshots. The Cypress, Playwright and Vitest plugins use it and record the result in the [manifest](/docs/reference/manifest) under `extra.pixsame.analysis`. The package is at 0.x, so the API may change before 1.0. You can also use it directly to build your own adapter or tooling.

- Install, the API and how it decides are on the [product page](/products/analysis).
- The [manifest](/docs/reference/manifest) page explains what a run records and where to find the specification.
