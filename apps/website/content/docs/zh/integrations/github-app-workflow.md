---
title: 设置您的工作流
description: 把清单和快照文件夹作为 artifact 上传，这样 GitHub App 就能在 Pull Request 上给出报告。
order: 11
reviewed: false
---

# 设置您的工作流

App 只读取一个工作流 artifact。请在同一步中上传清单和快照文件夹，并且在测试失败时也要上传：失败的运行恰恰是您需要审查的。

请让工作流在 `pull_request` 上运行。App 会为由 `pull_request`、`pull_request_target` 和 `push` 触发、且属于某个打开的 Pull Request 的运行给出报告。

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

插件会把清单写入 `<screenshotsFolder>/visual-regression-manifest.<testingType>.json`，默认位于 `cypress/screenshots/`。除非您修改了 `imagesPath`，基线以及失败比对产生的 `.actual.png` 和 `.diff.png` 文件都在每个测试文件旁边的 `__image_snapshots__` 中。对于组件测试，该文件夹位于测试文件旁边，例如 `src/**/__image_snapshots__/**`：请把它加入 `path`。

请在这个作业中保持 `pluginVisualRegressionUpdateImages` 关闭。App 需要 `.actual.png` 文件。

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

每个 Playwright worker 都会把自己的清单写入 `test-results/visual-regression-manifest.playwright.w<n>.json`，App 会把它们合并。默认情况下，基线以及 `.actual.png` 和 `.diff.png` 文件位于每个测试文件旁边的 `__image_snapshots__` 中。如果您修改了 `imagesPath` 或测试所在的文件夹，请相应修改 `path`。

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

每个 Vitest 项目（浏览器实例）都会把自己的清单写入 `test-results/visual-regression-manifest.vitest.<project>.json`，App 会把它们合并。默认情况下，基线以及 `.actual.png` 和 `.diff.png` 文件位于每个测试文件旁边的 `__image_snapshots__` 中。如果您修改了 `imagesPath` 或测试所在的文件夹，请相应修改 `path`。

## artifact 的规则

- 如上所示，使用一个包含所有路径的 `upload-artifact` 步骤。图片与清单之间的相对位置会保持不变。
- 除非您在[配置](/docs/integrations/github-app-config)中设置了 `artifacts`，否则任何 artifact 名称都可以。并行的作业可以上传多个 artifact，App 会把它们合并。
- 同一次运行的所有 artifact 合计最大 256 MiB，artifact 中的单个文件最大 16 MiB。放不进剩余额度的 artifact 会被跳过，并在报告中说明。更大的文件会被丢弃。
- App 会保留 artifact 中每个不超过 16 MiB 的 `.json` 和 `.png` 文件，其他一概不保留。

其他工具：请在图片旁边写出一份[清单](/docs/reference/manifest)，并以同样的方式上传两者。
