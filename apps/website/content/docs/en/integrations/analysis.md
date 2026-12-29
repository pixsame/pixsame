---
title: Analysis package
description: '`@pixsame/analysis`: says what changed in a failed screenshot comparison, in plain words, with no model and no network.'
order: 6
---

# Analysis package

`@pixsame/analysis` says what changed in a failed screenshot comparison: the changed areas, layout shifts, whether it looks like rendering noise, one sentence, and a key that groups the same change across screenshots. The Cypress, Playwright and Vitest plugins use it and record the result in the [manifest](/docs/reference/manifest) under `extra.pixsame.analysis`. It is at 0.x, so the API may still change before 1.0. Use the package directly to build your own adapter or tooling.

- Install, the API and how it decides are on the [product page](/products/analysis).
- The [manifest](/docs/reference/manifest) page explains what a run records and where to find the specification.
