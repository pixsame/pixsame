---
title: 自行架設
description: 用 Docker 執行你自己的 pixsame GitHub App，在 GitHub 上註冊，並放在反向代理後面。
order: 16
reviewed: false
---

# 自行架設

託管版 App 是免費的。如果檔案必須留在你自己的基礎設施上，就自己執行一份。程式碼完全相同，原始碼在 [pixsame/github-app](https://github.com/pixsame/github-app) 儲存庫。

你需要一台裝有 Docker 的主機、一個可公開存取的 HTTPS 位址，以及一個用來註冊 App 的 GitHub 帳號。

## 1. 註冊 GitHub App

在 GitHub 上依序開啟 **Settings**、**Developer settings**、**GitHub Apps**、**New GitHub App**，然後填入：

- **Webhook URL：** `https://<your-host>/api/github/webhooks`
- **Webhook secret：** 16 個字元以上的隨機字串。請保管好，下面會用到。
- **Permissions：** Actions 讀取、Checks 寫入、Contents 寫入、Pull requests 寫入、Metadata 讀取。原因請見[安全性與權限](/docs/integrations/github-app-security)。
- **Events：** `workflow_run`、`check_run` 和 `issue_comment`。

建立 App 後，記下它的 **App ID**，並產生一把**私鑰**（一個 `.pem` 檔案）。接著把 App 安裝到你的儲存庫。

## 2. 執行容器

建立一個 `.env` 檔案，並妥善保密：

```bash
APP_ID=123456
PRIVATE_KEY=<the .pem file as base64, on one line>
WEBHOOK_SECRET=<the webhook secret from step 1>
IMAGE_URL_SECRET=<another random string, 16 characters or more>
PUBLIC_URL=https://pixsame.example.com
```

金鑰的 base64 編碼：`base64 < private-key.pem | tr -d '\n'`。啟動映像檔：

```bash
docker run -d --name pixsame-github-app --restart unless-stopped \
  --env-file .env \
  -p 127.0.0.1:3100:3100 \
  -v pixsame-github-app-data:/data \
  ghcr.io/pixsame/github-app:main-<commit>
```

映像檔的標籤是 `main-` 加上建置所用的提交。你也可以在儲存庫中用 `docker build` 自行建置。映像檔監聽 3100 連接埠，並把 artifact 快取放在 `/data`。

在正式環境中（`NODE_ENV=production`，映像檔已設定），如果 `WEBHOOK_SECRET` 缺少、是預留位置，或短於 16 個字元，伺服器會拒絕啟動。`IMAGE_URL_SECRET` 也一樣。如果把它留空，App 會用 `WEBHOOK_SECRET` 簽署影像連結，此時檢查的是後者。

## 3. 反向代理

在 3100 連接埠前面放一個支援 HTTPS 的反向代理，並轉發所有路徑。GitHub 必須能連到 `/api/github/webhooks`，瀏覽器和 GitHub 的影像代理則必須能連到 `/img/`。`GET /healthz` 會回應 `ok`，可供你的監控使用。

請把 `TRUST_PROXY_HEADER` 設為代理放入用戶端位址的標頭，例如 `x-forwarded-for`，但只有在代理會覆寫該標頭時才能這麼做。App 會取其中最後一個位址。沒有設定的話，所有用戶端會共用同一個頻率限制額度。

## 設定項目

請設定 `APP_ID`、`PRIVATE_KEY`、`WEBHOOK_SECRET`、`IMAGE_URL_SECRET` 和 `PUBLIC_URL`。伺服器啟動時只檢查那兩個機密。沒有 `PUBLIC_URL` 時，影像連結會指向 `localhost`。其他設定都有預設值。

| 變數                                       | 預設值            | 意義                                                                                              |
| ------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------- |
| `APP_ID`                                   |                   | 你的 GitHub App 的 ID。                                                                           |
| `PRIVATE_KEY`                              |                   | 私鑰，PEM 格式或 PEM 的 base64。                                                                  |
| `WEBHOOK_SECRET`                           |                   | App 的 webhook secret。                                                                           |
| `IMAGE_URL_SECRET`                         |                   | 用來簽署影像連結。例如 `openssl rand -hex 32`。                                                   |
| `PUBLIC_URL`                               |                   | 你伺服器的公開來源，用於影像連結。                                                                |
| `CACHE_TTL_HOURS`                          | `24`              | artifact 在磁碟上保留多久。                                                                       |
| `CACHE_MAX_BYTES`                          | 1 GiB             | 快取的大小上限。最舊的 artifact 會先被移除。                                                      |
| `IMAGE_URL_TTL_HOURS`                      | `336`             | 影像連結的最長有效時間。                                                                          |
| `MAX_ARTIFACT_BYTES`                       | 256 MiB           | 同一次執行的所有 artifact 合計。不會超過 `CACHE_MAX_BYTES` 的一半。                               |
| `MAX_FILE_BYTES`                           | 16 MiB            | 從 artifact 中取出的單一檔案大小上限。                                                            |
| `IMAGE_RATE_LIMIT_PER_MINUTE`              | `120`             | 每個用戶端每分鐘的影像請求數。`0` 表示關閉限制。                                                  |
| `IMAGE_RATE_LIMIT_BURST`                   | `30`              | 用戶端可以一次發出的影像請求數。                                                                  |
| `TRUST_PROXY_HEADER`                       |                   | 含有用戶端位址的標頭，見上文。                                                                    |
| `MAX_CONCURRENT_DOWNLOADS`                 | `1`               | 同時進行的 artifact 下載數。                                                                      |
| `MAX_DOWNLOAD_QUEUE`                       | `50`              | 在 App 回應 `503` 之前，可以等待下載的影像請求數。                                                |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |                   | 選用。兩者一起設定才會啟用 `/setup` 頁面，見[隱私與資料](/docs/integrations/github-app-privacy)。 |
| `PORT`, `HOST`                             | `3100`, `0.0.0.0` | 伺服器監聽的位置。                                                                                |
| `LOG_LEVEL`, `LOG_FORMAT`                  | `info`, `json`    | 日誌。映像檔會把格式設為 `json`。                                                                 |

## 小型主機

App 會把 artifact 以串流方式寫入磁碟，從不整份放在記憶體中，所以不論 artifact 多大，記憶體用量都很低。請把 `MAX_CONCURRENT_DOWNLOADS` 維持在 1 或 2。磁碟區要留出 `CACHE_MAX_BYTES` 再加上一個 artifact 的空間。

要清除快取，請刪除磁碟區或快取資料夾。App 會再從 GitHub 重新下載它需要的內容。
