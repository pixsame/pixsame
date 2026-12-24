---
title: 配置
description: pixsame GitHub App 的可选文件 .github/pixsame.yml，列出每个键及其默认值。
order: 12
reviewed: false
---

# 配置

常见的使用方式不需要任何配置。如果想改动什么，请在仓库中添加 `.github/pixsame.yml`。App 从默认分支读取它，所以合并之后修改才会生效。如果仓库中没有这个文件，App 会到您组织的 `.github` 仓库中查找。

```yaml
# 所有键都是可选的；以下是默认值
version: 1
artifacts: ['**']
perImageChecks: 10
images: true
snapshotDirs: []
```

只要有一个值错误或出现未知的键，整个文件就视为无效。此时 App 会使用默认值，并在报告中说明。

## 键

| 键                  | 默认值                                            | 作用                                                                         |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| `version`           | `1`                                               | 此文件的版本。目前只有 `1`。                                                 |
| `artifacts`         | `['**']`                                          | 要读取的 artifact 名称，使用 glob。                                          |
| `manifestGlob`      | `**/visual-regression-manifest{,.*}.json`         | artifact 中哪些文件是清单，使用 glob。                                       |
| `projectRoot`       | `''`                                              | 清单在仓库中所在的文件夹，用于清单本身没有写明的情况。在 monorepo 中使用。   |
| `commentCommand`    | `approve-visuals`                                 | 用于批准的命令。默认是 `/approve-visuals`。`/pixsame approve` 始终有效。     |
| `snapshotDirs`      | `[]`                                              | 允许写入基线的文件夹，例如 `['cypress/e2e']`。为空表示除内置规则外不设限制。 |
| `perImageChecks`    | `10`                                              | 有多少张失败的截图拥有带 **Approve** 按钮的独立检查。`0` 表示关闭。          |
| `images`            | `true`                                            | `false` 会让报告只含文字，此时 App 不提供任何图片。                          |
| `imageTtlDays`      | `14`                                              | 图片链接的有效天数。服务器可以设置上限。                                     |
| `maxCommentEntries` | `20`                                              | 评论中有多少张失败的截图会显示图片。其余的放在折叠的列表中。                 |
| `checkName`         | `pixsame`                                         | 汇总检查的名称。每张截图的检查命名为 `<checkName>: <screenshot>`。           |
| `commitMessage`     | `test: approve visual baselines ({count} images)` | 批准提交的提交信息。占位符：`{count}`、`{names}`、`{user}`、`{run}`。        |

## 何时设置什么

- 截图包含敏感内容：设置 `images: false`。参阅[隐私与数据](/docs/integrations/github-app-privacy)。
- 有多个 artifact，只有其中一部分含有截图：在 `artifacts` 中列出它们的名称。
- 基线位于新文件夹中：把该文件夹加入 `snapshotDirs`。这样 "Approve all" 也会涵盖那里的新基线。参阅[审查与批准](/docs/integrations/github-app-review)。
- 失败的截图很多：调高 `perImageChecks`（最多 50）。
