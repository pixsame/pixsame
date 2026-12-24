---
title: 安全与权限
description: pixsame GitHub App 能在您的仓库中做什么、为什么需要每一项权限，以及批准时有哪些检查。
order: 14
reviewed: false
---

# 安全与权限

## 权限

| 权限          | 访问 | 原因                                   |
| ------------- | ---- | -------------------------------------- |
| Actions       | 读取 | 列出并下载一次运行的工作流 artifact。  |
| Checks        | 写入 | 发布检查及其按钮。                     |
| Contents      | 写入 | 读取基线，并把已批准的基线提交到分支。 |
| Pull requests | 写入 | 发布报告评论，并响应批准评论。         |
| Metadata      | 读取 | GitHub 要求每个 App 都具备。           |

App 监听这些事件：`workflow_run`、`check_run`、`issue_comment` 和 `pull_request`。

App 无法访问您的密钥，也不会运行您的代码。它只读取 artifact 中的 PNG 和 JSON 文件，其他内容一概不读。

## 谁可以批准

只有对仓库拥有 admin、maintain 或 write 权限的人。机器人不能批准。

## 批准可以写入什么

artifact 来自 CI，所以任何能修改工作流的人都能控制其中的内容。因此 App 会检查每一次批准：

- 只写入 `.png` 文件，并且只写入您仓库内清单所指定的基线路径。
- 拒绝位于 `.github/` 等点开头文件夹、`node_modules` 中的路径，以及含有 `..` 段、反斜杠或 Windows 保留名称的路径。
- 拒绝替换符号链接、子模块或文件夹。
- 设置了 `snapshotDirs` 时，只写入这些文件夹之下。
- 检查图片是否是格式正确的 PNG；如果清单里有哈希，还会检查图片是否与之相符。
- 没有截图的文件夹中的新基线不属于 **Approve all**，需要按名称批准。
- 批准与报告所对应的那次运行和那个提交绑定。如果分支已有新提交，App 会拒绝。
- App 从不强制推送。一次批准就是一个提交，最多包含 200 张图片。

Fork：App 无法向 fork 推送，所以只发布报告。

## 报告问题

发现了安全问题？请参阅仓库的[安全政策](https://github.com/pixsame/pixsame/blob/main/SECURITY.md)。
