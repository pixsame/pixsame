---
title: 审查与批准
description: 通过按钮或评论在 Pull Request 中批准有变化的截图，以及 App 在提交之前会检查什么。
order: 13
reviewed: false
---

# 审查与批准

批准的意思是：新截图是正确的，请把它设为基线。App 会把本次运行产生的 `.actual.png` 图片复制到基线文件上，并提交到 Pull Request 的分支。不会重新渲染，您看到的图片就是进入 git 的图片。

## 用按钮

- 检查 `pixsame` 带有 **Approve all** 和 **Refresh report** 两个按钮。
- 每张失败的截图都有自己的检查 `pixsame: <screenshot>`，带有 **Approve** 按钮。这类检查最多为 `perImageChecks` 张截图创建，默认是 10 张。

## 用评论

在 Pull Request 上评论。命令必须是评论中第一个非空行：

```text
/pixsame approve
```

这会批准所有需要查看的截图。如果只批准其中一部分，请按报告中显示的样子，把名称放在反引号里：

```text
/pixsame approve `home page renders_#0` `nav_#0`
```

如果同一个名称对应多个目标，请加上目标：`` `name (linux / chrome)` ``。`/approve-visuals` 同样有效，您设置为 `commentCommand` 的命令也一样。

App 开始处理时会用 👀 回应，提交完成时用 🚀，无法完成时用 😕，并回复原因。

## 之后会发生什么

App 会在分支上为所有已批准的图片创建一个提交，作者是批准的人。这个提交会再次触发您的工作流，下一份报告会显示结果。如果某张截图与基线的字节完全相同，就会被跳过，所以再点一次不会有任何效果。

## 谁可以批准

只有对仓库有写权限的人。机器人不可以。详见[安全与权限](/docs/integrations/github-app-security)。

## App 拒绝批准的情况

- **分支已有新提交。** 一份报告对应一次运行和一个提交。有新提交时，请等待新的报告。重新运行工作流也是如此：请在最新一次尝试的报告中批准。
- **来自 fork 的 Pull Request。** App 会在来自 fork 的 Pull Request 上发布报告，但无法向其推送。请自行把 `.actual.png` 文件复制到基线上。
- **已关闭的 Pull Request。** 没有可批准的内容。
- **新文件夹中的新基线。** 如果某个文件夹里还没有任何 `.png`，其中的新基线不会包含在 **Approve all** 和不带名称的 `/pixsame approve` 中。报告会标出它。请检查路径，然后按名称或用它自己的按钮批准。位于 `snapshotDirs` 中的文件夹不算新文件夹。
- **一次批准太多。** 一次批准最多处理 200 张截图。其余的请按名称批准。

更多情况见[故障排查](/docs/integrations/github-app-troubleshooting)。
