---
title: Set up your workflow
description: Upload the manifest and the snapshot folders as an artifact, so the GitHub App can report on the pull request.
order: 11
---

# Set up your workflow

The App reads one workflow artifact. Upload the manifest and the snapshot folders in a single step, and upload also when the tests fail: a failing run is the one you want to review.

Run the workflow on `pull_request`. The App reports on runs triggered by `pull_request`, `pull_request_target` and `push` that belong to an open pull request.

## Cypress

```yaml
name: visual
on: pull_request
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx cypress run
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression
          path: |
            cypress/screenshots/visual-regression-manifest.*.json
            cypress/**/__image_snapshots__/**
```

The plugin writes the manifest to `<screenshotsFolder>/visual-regression-manifest.<testingType>.json`, by default in `cypress/screenshots/`. Baselines and the `.actual.png` and `.diff.png` files of failed comparisons are in `__image_snapshots__` next to each spec, unless you changed `imagesPath`. For component tests the folder is next to the spec, for example `src/**/__image_snapshots__/**`: add it to `path`.

Keep `pluginVisualRegressionUpdateImages` off in this job. The App needs the `.actual.png` files.

## Playwright

```yaml
name: visual
on: pull_request
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression
          path: |
            test-results/visual-regression-manifest.*.json
            tests/**/__image_snapshots__/**
```

Every Playwright worker writes its own manifest to `test-results/visual-regression-manifest.playwright.w<n>.json`. The App merges them. Baselines and the `.actual.png` and `.diff.png` files are in `__image_snapshots__` next to each test file by default. If you changed `imagesPath` or the folder of your tests, change `path`.

## Vitest

```yaml
name: visual
on: pull_request
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx vitest run
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression
          path: |
            test-results/visual-regression-manifest.*.json
            src/**/__image_snapshots__/**
```

Each Vitest project (browser instance) writes its own manifest to `test-results/visual-regression-manifest.vitest.<project>.json`. The App merges them. Baselines and the `.actual.png` and `.diff.png` files are in `__image_snapshots__` next to each test file by default. If you changed `imagesPath` or the folder of your tests, change `path`.

## Rules for the artifact

- Use one `upload-artifact` step with all paths, as above. The images keep their position relative to the manifest.
- Any artifact name works unless you set `artifacts` in [the config](/docs/integrations/github-app-config). Parallel jobs can upload several artifacts. The App merges them.
- All artifacts of one run together can be up to 256 MiB, and one file in an artifact up to 16 MiB. An artifact that does not fit in what is left is skipped with a note in the report. A bigger file is dropped.
- The App keeps every `.json` and `.png` file of the artifact, up to 16 MiB each, and nothing else.

Other tools: write a [manifest](/docs/reference/manifest) next to the images and upload both the same way.
