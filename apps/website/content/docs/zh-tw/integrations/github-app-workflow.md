---
title: 設定你的工作流程
description: 把清單和快照資料夾當作 artifact 上傳，GitHub App 才能在 Pull Request 上回報。
order: 11
reviewed: false
---

# 設定你的工作流程

App 會讀取一個工作流程 artifact。請在同一個步驟中上傳清單和快照資料夾，而且測試失敗時也要上傳，因為失敗的那次執行正是你要審閱的。

請讓工作流程在 `pull_request` 時執行。App 會回報由 `pull_request`、`pull_request_target` 和 `push` 觸發、且屬於某個開啟中 Pull Request 的執行。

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

外掛會把清單寫到 `<screenshotsFolder>/visual-regression-manifest.<testingType>.json`，預設位於 `cypress/screenshots/`。基準，以及比對失敗時產生的 `.actual.png` 和 `.diff.png` 檔案，都放在各個規格檔旁的 `__image_snapshots__` 中，除非你更改了 `imagesPath`。元件測試的資料夾在規格檔旁邊，例如 `src/**/__image_snapshots__/**`，請把它加進 `path`。

請在這個工作中保持關閉 `pluginVisualRegressionUpdateImages`。App 需要 `.actual.png` 檔案。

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

每個 Playwright worker 都會把自己的清單寫到 `test-results/visual-regression-manifest.playwright.w<n>.json`，App 會把它們合併。基準，以及 `.actual.png` 和 `.diff.png` 檔案，預設都放在各個測試檔旁的 `__image_snapshots__` 中。如果你更改了 `imagesPath` 或測試資料夾，請一併修改 `path`。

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

每個 Vitest 專案（瀏覽器實例）都會把自己的清單寫到 `test-results/visual-regression-manifest.vitest.<project>.json`，App 會把它們合併。基準，以及 `.actual.png` 和 `.diff.png` 檔案，預設都放在各個測試檔旁的 `__image_snapshots__` 中。如果你更改了 `imagesPath` 或測試資料夾，請一併修改 `path`。

## artifact 的規則

- 如上所示，用一個 `upload-artifact` 步驟上傳所有路徑。影像與清單之間的相對位置會被保留。
- 除非你在[設定](/docs/integrations/github-app-config)中指定了 `artifacts`，否則 artifact 可以取任何名稱。平行的工作可以上傳多個 artifact，App 會把它們合併。
- 同一次執行的所有 artifact 合計最大 256 MiB，artifact 中的單一檔案最大 16 MiB。放不進剩餘額度的 artifact 會被略過，並在報告中附上說明；過大的檔案則會被捨棄。
- App 會保留 artifact 中每個不超過 16 MiB 的 `.json` 和 `.png` 檔案，其他一概不保留。

其他工具：在影像旁寫出一份[清單](/docs/reference/manifest)，再用同樣的方式把兩者一起上傳。
