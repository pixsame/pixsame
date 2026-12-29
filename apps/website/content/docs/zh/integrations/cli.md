---
title: pixsame 命令行
description: 'pixsame 命令行：查看失败的比较、刷新旧基线，并检查一次修改让页面发生了什么变化。'
order: 5
reviewed: false
---

# pixsame 命令行

`pixsame` 命令行适用于所有 pixsame 运行器。`review` 打开上次运行中失败的比较并替换基线，`baselines` 刷新在记录页面布局之前保存的基线，`snap` 说明自开始编辑以来页面发生了什么变化。它目前是 0.x 版本，因此选项在 1.0 之前可能还会变化。

- 安装、所有命令和选项，以及 `snap` 的退出码都在[产品页面](/products/cli)。
- `review` 读取运行器写出的[清单](/docs/reference/manifest)。旧版本保存的基线仍然可用；参见[旧基线](/docs/getting-started/old-baselines)。
