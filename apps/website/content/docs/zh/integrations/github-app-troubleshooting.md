---
title: 故障排查
description: 根据 pixsame GitHub App 发布的消息，解决常见问题。
order: 17
reviewed: false
---

# 故障排查

## 没有检查，也没有评论

请逐项排查：

1. App 已安装在这个仓库上。请查看您的账户或组织的安装设置。
2. 工作流是在 `pull_request`、`pull_request_target` 或 `push` 上运行的，并且没有被跳过或取消。
3. 这次运行属于一个**打开**的 Pull Request。App 会忽略已关闭和已合并的 Pull Request。
4. 工作流上传了 artifact。请参阅[设置您的工作流](/docs/integrations/github-app-workflow)。
5. 所有截图都通过了。此时 App 只发布检查，不发布评论，除非 Pull Request 上已有报告评论。请查看该提交的检查。

## 检查显示 "No visual regression manifest found"

该检查为中性状态，其文字中会给出原因：

- **没有匹配的工作流 artifact。** 您的 `artifacts` 设置与 artifact 名称不匹配，或者该作业没有上传任何内容。artifact 也可能已经过期：请检查仓库中 artifact 的保留期限。
- **没有文件匹配** `manifestGlob`。清单必须与图片一起上传。请检查上传步骤的 `path`。

## "Could not be read"

报告中提示有一个清单无法读取。App 只接受一个确定的格式版本。请更新写出清单的插件。早期插件使用的旧版 `version: 1` 格式的清单无法读取，请更新到 `@pixsame` 插件。

## artifact 被跳过

报告中显示 "over the download budget"。同一次运行的所有 artifact 合计最大 256 MiB。放不进剩余额度的 artifact 会被跳过。请只上传清单和快照文件夹。

## 报告里没有图片

- [配置](/docs/integrations/github-app-config)中设置了 `images: false`。
- 在 artifact 中找不到图片。请把它们与清单在同一步中上传，以保持它们相对于清单的位置。
- 配置文件无效。报告会显示 "Config `.github/pixsame.yml` is invalid"，App 使用了默认值。

## 图片无法加载

- **链接已过期。** 链接最长有效 14 天。链接无效或已过期时会返回 `401`。新的运行会生成新的链接。
- **`410` 和空白占位图。** GitHub 上已经没有这个 artifact 了。请重新运行工作流。
- **`429`。** 同一地址在短时间内请求过多。请稍等片刻。
- **`503`。** 服务器正忙于下载。请稍后再试。

## 批准被拒绝

App 会回复原因：

- **需要写权限。** 只有拥有写权限的人才能批准。
- **报告对应的是另一个提交。** 分支已有新提交。请等待最新一次运行的报告。
- **工作流运行被重新运行过。** 请在最新一次尝试的报告中批准。
- **还没有报告。** 请等到这次运行被报告，或使用检查上的 **Refresh report**。
- **artifact 已不存在。** 请重新运行工作流。
- **Pull Request 来自 fork。** App 无法向 fork 推送。
- **评论后没有任何反应。** 命令必须是评论中第一个非空行，例如 `/pixsame approve`。
- **没有这样的截图，或者名称匹配多个。** 请从报告中复制名称。对应多个目标时，请使用完整名称，例如 `` `name (linux / chrome)` ``。
- **"Approval failed"。** 提交可能没有成功。请使用 **Refresh report**，然后再试一次。

## 有一张截图没有被批准

当 **Approve all** 提交了一部分图片而没有提交另一部分时，回复会逐一列出原因：

- 没有截图的文件夹中的新基线：请按名称批准，参阅[审查与批准](/docs/integrations/github-app-review)；
- 路径在 `snapshotDirs` 之外、在点开头的文件夹中，或因其他原因被拒绝：参阅[安全与权限](/docs/integrations/github-app-security)；
- `.actual.png` 已不在 artifact 中，或者图片不是有效的 PNG，或者与清单中的哈希不符；
- 基线的位置上是符号链接、子模块或文件夹；
- 一次批准中超过 200 张截图；
- 已经批准过：基线的字节完全相同。

## 仍然没有解决？

汇总检查和评论的末尾都会写明 App 当前运行的构建版本，例如 `pixsame · deployed 3bbb4b8`。检查 "No visual regression manifest found" 没有这一行。当您[联系我们](/contact)或在[仓库](https://github.com/pixsame/pixsame/issues)中提交 issue 时，请附上它。
