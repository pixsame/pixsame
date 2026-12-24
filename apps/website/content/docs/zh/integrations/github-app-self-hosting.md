---
title: 自行部署
description: 用 Docker 运行您自己的 pixsame GitHub App，在 GitHub 上注册，并把它放在反向代理之后。
order: 16
reviewed: false
---

# 自行部署

托管版 App 免费。如果文件必须留在您自己的基础设施上，可以运行自己的副本，代码是同一份。源码在 [pixsame/github-app](https://github.com/pixsame/github-app) 仓库中。

您需要一台装有 Docker 的主机、一个公开的 HTTPS 地址，以及一个用于注册 App 的 GitHub 账户。

## 1. 注册 GitHub App

在 GitHub 中依次打开 **Settings**、**Developer settings**、**GitHub Apps**、**New GitHub App**，然后填写：

- **Webhook URL：** `https://<your-host>/api/github/webhooks`
- **Webhook secret：** 一个 16 个字符以上的随机字符串。请保存好，下面会用到。
- **Permissions：** Actions 读取、Checks 写入、Contents 写入、Pull requests 写入、Metadata 读取。原因见[安全与权限](/docs/integrations/github-app-security)。
- **Events：** `workflow_run`、`check_run` 和 `issue_comment`。

创建 App，记下它的 **App ID**，并生成一个**私钥**（`.pem` 文件）。然后把 App 安装到您的仓库上。

## 2. 运行容器

创建一个 `.env` 文件，并妥善保密：

```bash
APP_ID=123456
PRIVATE_KEY=<the .pem file as base64, on one line>
WEBHOOK_SECRET=<the webhook secret from step 1>
IMAGE_URL_SECRET=<another random string, 16 characters or more>
PUBLIC_URL=https://pixsame.example.com
```

私钥的 base64 可以这样得到：`base64 < private-key.pem | tr -d '\n'`。启动镜像：

```bash
docker run -d --name pixsame-github-app --restart unless-stopped \
  --env-file .env \
  -p 127.0.0.1:3100:3100 \
  -v pixsame-github-app-data:/data \
  ghcr.io/pixsame/github-app:main-<commit>
```

镜像标签为 `main-` 加上构建所用的提交。您也可以在仓库中用 `docker build` 自行构建。镜像监听 3100 端口，并把 artifact 缓存放在 `/data` 中。

在生产环境中（`NODE_ENV=production`，镜像已设置），如果 `WEBHOOK_SECRET` 缺失、是占位符或短于 16 个字符，服务器会拒绝启动。`IMAGE_URL_SECRET` 同样如此。如果把它留空，App 会用 `WEBHOOK_SECRET` 给图片链接签名，此时检查的是后者。

## 3. 反向代理

请在 3100 端口前放置一个支持 HTTPS 的反向代理，并转发所有路径。GitHub 必须能访问 `/api/github/webhooks`，浏览器和 GitHub 的图片代理必须能访问 `/img/`。`GET /healthz` 返回 `ok`，可用于您的监控。

把 `TRUST_PROXY_HEADER` 设置为代理用来存放客户端地址的请求头，例如 `x-forwarded-for`，但前提是代理会覆盖该请求头。App 取其中最后一个地址。如果不设置，所有客户端共用同一个限速桶。

## 设置项

请设置 `APP_ID`、`PRIVATE_KEY`、`WEBHOOK_SECRET`、`IMAGE_URL_SECRET` 和 `PUBLIC_URL`。服务器启动时只检查那两个密钥。没有 `PUBLIC_URL` 时，图片链接会指向 `localhost`。其他设置都有默认值。

| 变量                                       | 默认值            | 含义                                                                                              |
| ------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------- |
| `APP_ID`                                   |                   | 您的 GitHub App 的 ID。                                                                           |
| `PRIVATE_KEY`                              |                   | 私钥，PEM 格式或 PEM 的 base64。                                                                  |
| `WEBHOOK_SECRET`                           |                   | App 的 Webhook secret。                                                                           |
| `IMAGE_URL_SECRET`                         |                   | 用于给图片链接签名。例如 `openssl rand -hex 32`。                                                 |
| `PUBLIC_URL`                               |                   | 您服务器的公开源地址，用于图片链接。                                                              |
| `CACHE_TTL_HOURS`                          | `24`              | artifact 在磁盘上保留多久。                                                                       |
| `CACHE_MAX_BYTES`                          | 1 GiB             | 缓存的大小上限。最旧的 artifact 会先被清除。                                                      |
| `IMAGE_URL_TTL_HOURS`                      | `336`             | 图片链接的最长有效期。                                                                            |
| `MAX_ARTIFACT_BYTES`                       | 256 MiB           | 同一次运行的所有 artifact 合计。不会超过 `CACHE_MAX_BYTES` 的一半。                               |
| `MAX_FILE_BYTES`                           | 16 MiB            | 从 artifact 中读取的单个文件的最大大小。                                                          |
| `IMAGE_RATE_LIMIT_PER_MINUTE`              | `120`             | 每个客户端每分钟的图片请求数。`0` 表示关闭限制。                                                  |
| `IMAGE_RATE_LIMIT_BURST`                   | `30`              | 客户端可以一次性发出的图片请求数。                                                                |
| `TRUST_PROXY_HEADER`                       |                   | 含有客户端地址的请求头，见上文。                                                                  |
| `MAX_CONCURRENT_DOWNLOADS`                 | `1`               | 同时进行的 artifact 下载数。                                                                      |
| `MAX_DOWNLOAD_QUEUE`                       | `50`              | 在 App 返回 `503` 之前，最多可以等待下载的图片请求数。                                            |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |                   | 可选。两者一起设置才会启用 `/setup` 页面，见[隐私与数据](/docs/integrations/github-app-privacy)。 |
| `PORT`, `HOST`                             | `3100`, `0.0.0.0` | 服务器监听的位置。                                                                                |
| `LOG_LEVEL`, `LOG_FORMAT`                  | `info`, `json`    | 日志设置。镜像把格式设为 `json`。                                                                 |

## 小型主机

App 以流的方式把 artifact 写入磁盘，从不把它整个放在内存中，所以无论 artifact 多大，内存占用都很低。请把 `MAX_CONCURRENT_DOWNLOADS` 保持在 1 或 2。给卷留出 `CACHE_MAX_BYTES` 加上一个 artifact 的空间。

要清空缓存，删除卷或缓存文件夹即可。App 会从 GitHub 重新下载它需要的内容。
