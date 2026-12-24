---
title: GitHub App
description: 在 Pull Request 上以检查和评论的形式展示视觉回归结果，并支持一键批准基线。
order: 10
reviewed: false
---

# GitHub App

pixsame GitHub App 会把一次 CI 运行产生的截图展示在 Pull Request 上。审查者直接在那里批准新的基线，无需检出分支，也无需重新运行测试。

## 它做什么

工作流运行结束后，App 会：

1. 下载包含[清单](/docs/reference/manifest)和图片的 artifact；
2. 发布一个名为 `pixsame` 的检查，并为前 10 张失败的截图各发布一个带 **Approve** 按钮的检查；
3. 当有内容需要查看时，在 Pull Request 上发布一条评论。前 20 张失败的截图会显示旧图、差异图和新图，通过的截图则折叠起来。

全部通过的运行只会得到检查。如果 Pull Request 上已有报告评论，App 会更新它。

审查者可以点击检查上的按钮，或评论 `/pixsame approve` 来批准。随后 App 会把新的基线图片提交到该 Pull Request 的分支，提交的作者就是批准的人。详见[审查与批准](/docs/integrations/github-app-review)。

## 适用范围

- [Cypress 插件](/docs/integrations/cypress-plugin)和 [Playwright 插件](/docs/integrations/playwright-reporter)：两者都会写入清单。
- [Vitest](/docs/integrations/vitest)：即将推出，它将写入同样的清单。
- 其他任何能写出[清单](/docs/reference/manifest)的工具。

## 安装

1. 打开 [GitHub 上的 pixsame App](https://github.com/apps/pixsame)，选择 **Install**。
2. 选择您的账户或组织，然后选择所有仓库或仅部分仓库。
3. [设置您的工作流](/docs/integrations/github-app-workflow)以上传 artifact。
4. 创建一个 Pull Request。工作流运行结束后，报告就会出现。

托管版 App 运行在 `github.pixsame.com`，免费使用。您也可以[自行部署](/docs/integrations/github-app-self-hosting)。

## 接下来

- [设置您的工作流](/docs/integrations/github-app-workflow)
- [配置](/docs/integrations/github-app-config)
- [审查与批准](/docs/integrations/github-app-review)
- [安全与权限](/docs/integrations/github-app-security)
- [隐私与数据](/docs/integrations/github-app-privacy)
- [故障排查](/docs/integrations/github-app-troubleshooting)
