---
title: analysis 包
description: '`@pixsame/analysis`：用文字说明失败的截图比较中发生了什么变化，没有模型，也没有网络。'
order: 6
reviewed: false
---

# analysis 包

`@pixsame/analysis` 说明失败的截图比较中发生了什么变化：变化区域、布局位移、是否像渲染噪声、一句话，以及一个让同一处变化在多张截图中归为一组的键。Cypress、Playwright 和 Vitest 插件都使用它，并把结果记录在[清单](/docs/reference/manifest)的 `extra.pixsame.analysis` 下。它目前是 0.x 版本，因此 API 在 1.0 之前可能还会变化。您可以直接使用这个包来构建自己的适配器或工具。

- 安装、API 以及判断方式都在[产品页面](/products/analysis)。
- [清单](/docs/reference/manifest)页面说明了一次运行会记录什么，以及规范在哪里。
