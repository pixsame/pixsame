---
title: 隐私与数据
description: 托管版 pixsame GitHub App 会存储什么、存在哪里、保存多久。没有数据库。
order: 15
reviewed: false
---

# 隐私与数据

本页描述的是位于 `github.pixsame.com` 的托管版 App，内容与代码的实际行为一致。[隐私政策](/privacy)涵盖的是 pixsame.com。

## 存储了什么

- **没有数据库。** App 不保存账户，也不保存历史记录。
- **artifact 文件存放在服务器磁盘上。** 只保留 artifact 中的 PNG 和 JSON 文件，这样图片链接才能继续有效，批准时也能读取图片。zip 文件在解压后立即删除。
- **下载后保留 24 小时**，总量最多 1 GiB。缓存写满时，最旧的 artifact 会先被清除。缓存每小时清理一次。
- **没有其他内容。** App 不记录谁打开了图片。它只在内存中使用客户端地址来限制请求频率。
- **服务器的运行日志：** 包括处理过的事件、仓库名称、运行 id 和错误。日志中不含图片。

## 图片链接

报告中的缩略图由 App 通过带签名且会过期的链接提供。有效期由 App 设定，最长 14 天。您可以在[配置](/docs/integrations/github-app-config)中用 `imageTtlDays` 缩短它。

- 链接是**签名的，而不是加密的**。其中包含安装 id、所有者、仓库、运行 id、artifact id 和文件路径，任何拿到链接的人都能读到这些信息。签名只能防止篡改。
- 任何拿到链接的人，在它过期之前都能打开该图片。请据此决定 Pull Request 的分享范围。
- 缓存的文件被清除后，较早的链接仍然有效：只要 GitHub 还保留着 artifact，App 就会从 GitHub 重新下载。artifact 的保留期限在您的仓库中设置。超过期限后，该链接会返回 `410` 和一张占位图。
- GitHub 通过它自己的图片代理显示图片，代理可能会为自身用途保留一份副本。App 无法删除这份副本，链接过期也不会让它消失。

## App 在 GitHub 上读取和写入什么

- 读取它所报告的运行的 artifact、Pull Request、`.github/pixsame.yml`，以及批准者是否拥有写权限。
- 写入检查、每个 Pull Request 一条评论、表情回应以及批准提交。该提交的作者是批准的人，使用其 GitHub 用户名和 no-reply 邮箱地址。

完整的权限列表见[安全与权限](/docs/integrations/github-app-security)。

## 敏感截图

如果您的截图中的数据不能离开自己的基础设施：

- 设置 `images: false`，得到纯文本报告。App 仍会下载并缓存 artifact，因为它要读取清单，批准时也需要图片，只是不再提供图片。
- 或者[运行您自己的实例](/docs/integrations/github-app-self-hosting)，这样文件就留在您自己的服务器上。
