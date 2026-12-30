---
title: 隐私与数据
description: 托管版 pixsame GitHub App 会存储什么、存在哪里、保存多久。没有数据库。
order: 15
reviewed: false
---

# 隐私与数据

本页描述的是位于 `github.pixsame.com` 的托管版 App，内容与代码的实际行为一致。[隐私政策](/privacy)是 pixsame.com 和本 App 的法律文本。本页给出技术细节。

## 存储了什么

- **没有数据库。** App 不保存账户，也不保存历史记录。
- **artifact 文件存放在服务器磁盘上。** 只保留 artifact 中的 `.json` 和 `.png` 文件，这样图片链接才能继续有效，批准时也能读取图片。zip 文件在解压后立即删除。
- **每次下载后保留 24 小时**，总量最多 1 GiB。之后打开的链接会重新下载 artifact，24 小时重新计算。缓存写满时，最旧的 artifact 会先被清除。缓存每小时清理一次。
- **没有谁打开了图片的清单。** App 自己不做记录，只在内存中使用客户端地址来限制请求频率。不过服务器的请求日志包含该地址，见下文“日志”。
- **服务器的运行日志：** 包括处理过的事件、仓库名称、运行 id 和错误。日志中不含图片。下面的小节说明 setup 页面和 Marketplace 事件会增加哪些内容。

## 图片链接

报告中的缩略图由 App 通过带签名且会过期的链接提供。有效期由 App 设定，最长 14 天。您可以在[配置](/docs/integrations/github-app-config)中用 `imageTtlDays` 缩短它。

- 链接是**签名的，而不是加密的**。其中包含安装 id、所有者、仓库、运行 id、artifact id 和文件路径，任何拿到链接的人都能读到这些信息。签名只能防止篡改。
- 任何拿到链接的人，在它过期之前都能打开该图片。请据此决定 Pull Request 的分享范围。
- 缓存的文件被清除后，较早的链接仍然有效：只要 GitHub 还保留着 artifact，App 就会从 GitHub 重新下载。artifact 的保留期限在您的仓库中设置。超过期限后，该链接会返回 `410` 和一张占位图。
- GitHub 通过它自己的图片代理显示图片，代理可能会为自身用途保留一份副本。App 无法删除这份副本，链接过期也不会让它消失。

## App 在 GitHub 上读取和写入什么

- 读取它所报告的运行的 artifact、Pull Request、`.github/pixsame.yml`（来自仓库，或来自组织的 `.github` 仓库），以及批准者是否拥有写权限。
- 写入检查、每个 Pull Request 一条评论、表情回应以及批准提交。该提交的作者是批准的人，使用其 GitHub 用户名和 no-reply 邮箱地址。

完整的权限列表见[安全与权限](/docs/integrations/github-app-security)。

## setup 页面

安装 App 后，GitHub 可能会把您带到 App 服务器上的 `/setup`。只有服务器配置了 GitHub 客户端 id 和密钥时，这个页面才会开启。它用来确认这个安装属于您：

- 您通过 GitHub（OAuth）登录。App 会设置一个名为 `pixsame_setup` 的 cookie，有效期 10 分钟，内含一个随机 state 值和安装 id。
- App 用您的用户令牌向 GitHub 发起三次调用：`/user`、`/user/installations` 和 `/user/marketplace_purchases`。然后撤销该令牌。令牌不会被存储。
- 页面显示您的登录名、安装了 App 的账户，以及 Marketplace 套餐（如果有）。

## 日志

服务器会写日志行。它们不是数据库，App 也不会再读取它们。除了事件、仓库名称、运行 id 和错误之外，日志还包含：

- **请求：** 时间、方法、被请求的路径、状态、响应时间和请求头。请求头中包含客户端地址、user agent，在 setup 页面上还有 `pixsame_setup` cookie。对于图片，路径中包含签名链接。App 前面的反向代理会写一份类似的访问日志，包含客户端地址、完整的请求行和 user agent。
- **setup 页面：** 您的 GitHub 登录名、安装 id、安装了 App 的账户的登录名，以及 Marketplace 套餐名称。
- **Marketplace 事件：** 有人购买、更改或取消套餐时，App 会记录操作、账户的登录名、类型和 id、套餐名称和 id、生效日期以及发送者的登录名。

日志按大小轮转，较旧的行会被覆盖。我们的目标是保留不超过 14 天。参见[隐私政策](/privacy)。

## 敏感截图

如果您的截图中的数据不能离开自己的基础设施：

- 设置 `images: false`，得到纯文本报告。App 仍会下载并缓存 artifact，因为它要读取清单，批准时也需要图片，只是不再提供图片。
- 或者[运行您自己的实例](/docs/integrations/github-app-self-hosting)，这样文件就留在您自己的服务器上。
