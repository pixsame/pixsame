---
title: Self-hosting
description: Run your own copy of the pixsame GitHub App with Docker, register it on GitHub and put it behind a reverse proxy.
order: 16
---

# Self-hosting

The hosted App is free. Run your own copy when the files must stay on your infrastructure. It is the same code. The source is in the [pixsame/github-app](https://github.com/pixsame/github-app) repository.

You need a host with Docker, a public HTTPS address for it, and a GitHub account to register the App.

## 1. Register the GitHub App

On GitHub open **Settings**, **Developer settings**, **GitHub Apps**, **New GitHub App**. Enter:

- **Webhook URL:** `https://<your-host>/api/github/webhooks`
- **Webhook secret:** a random string of 16 characters or more. Keep it, you need it below.
- **Permissions:** Actions read, Checks write, Contents write, Pull requests write, Metadata read. Why: [Security and permissions](/docs/integrations/github-app-security).
- **Events:** `workflow_run`, `check_run` and `issue_comment`.

Create the App, note its **App ID**, and generate a **private key** (a `.pem` file). Then install the App on your repositories.

## 2. Run the container

Create an `.env` file and keep it secret:

```bash
APP_ID=123456
PRIVATE_KEY=<the .pem file as base64, on one line>
WEBHOOK_SECRET=<the webhook secret from step 1>
IMAGE_URL_SECRET=<another random string, 16 characters or more>
PUBLIC_URL=https://pixsame.example.com
```

The base64 of a key: `base64 < private-key.pem | tr -d '\n'`. Start the image:

```bash
docker run -d --name pixsame-github-app --restart unless-stopped \
  --env-file .env \
  -p 127.0.0.1:3100:3100 \
  -v pixsame-github-app-data:/data \
  ghcr.io/pixsame/github-app:main-<commit>
```

Images are tagged `main-` and the commit they were built from. Or build your own with `docker build` from the repository. The image listens on port 3100 and keeps the artifact cache in `/data`.

In production (`NODE_ENV=production`, which the image sets) the server refuses to start when `WEBHOOK_SECRET` is missing, is a placeholder, or is shorter than 16 characters. The same holds for `IMAGE_URL_SECRET`. If you leave it empty, the App signs image links with `WEBHOOK_SECRET`, and that one is checked instead.

## 3. Reverse proxy

Put a reverse proxy with HTTPS in front of port 3100 and forward every path. GitHub must reach `/api/github/webhooks`, and browsers and GitHub's image proxy must reach `/img/`. `GET /healthz` answers `ok` and is meant for your monitoring.

Set `TRUST_PROXY_HEADER` to the header in which the proxy puts the client address, for example `x-forwarded-for`, but only when the proxy overwrites that header. The App takes the last address in it. Without it, all clients share one rate-limit bucket.

## Settings

Set `APP_ID`, `PRIVATE_KEY`, `WEBHOOK_SECRET`, `IMAGE_URL_SECRET` and `PUBLIC_URL`. At start the server checks only the two secrets. Without `PUBLIC_URL`, image links point to `localhost`. The other settings have defaults.

| Variable                                   | Default           | Meaning                                                                                                           |
| ------------------------------------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `APP_ID`                                   |                   | ID of your GitHub App.                                                                                            |
| `PRIVATE_KEY`                              |                   | Private key, as PEM or as base64 of the PEM.                                                                      |
| `WEBHOOK_SECRET`                           |                   | Webhook secret of the App.                                                                                        |
| `IMAGE_URL_SECRET`                         |                   | Signs the image links. For example `openssl rand -hex 32`.                                                        |
| `PUBLIC_URL`                               |                   | Public origin of your server. Used in image links.                                                                |
| `CACHE_TTL_HOURS`                          | `24`              | How long an artifact stays on disk.                                                                               |
| `CACHE_MAX_BYTES`                          | 1 GiB             | Size limit of the cache. The oldest artifacts go first.                                                           |
| `IMAGE_URL_TTL_HOURS`                      | `336`             | Longest lifetime of an image link.                                                                                |
| `MAX_ARTIFACT_BYTES`                       | 256 MiB           | All artifacts of one run together. Never more than half of `CACHE_MAX_BYTES`.                                     |
| `MAX_FILE_BYTES`                           | 16 MiB            | Largest file taken from an artifact.                                                                              |
| `IMAGE_RATE_LIMIT_PER_MINUTE`              | `120`             | Image requests per client and minute. `0` turns the limit off.                                                    |
| `IMAGE_RATE_LIMIT_BURST`                   | `30`              | Image requests a client may make at once.                                                                         |
| `TRUST_PROXY_HEADER`                       |                   | Header with the client address, see above.                                                                        |
| `MAX_CONCURRENT_DOWNLOADS`                 | `1`               | Artifact downloads at the same time.                                                                              |
| `MAX_DOWNLOAD_QUEUE`                       | `50`              | Image requests that may wait for a download before the App answers `503`.                                         |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |                   | Optional. Both together turn on the `/setup` page, see [Privacy and data](/docs/integrations/github-app-privacy). |
| `PORT`, `HOST`                             | `3100`, `0.0.0.0` | Where the server listens.                                                                                         |
| `LOG_LEVEL`, `LOG_FORMAT`                  | `info`, `json`    | Logging. The image sets the format to `json`.                                                                     |

## Small hosts

The App streams an artifact to disk and never holds it in memory, so memory use stays low whatever the artifact size. Keep `MAX_CONCURRENT_DOWNLOADS` at 1 or 2. Give the volume room for `CACHE_MAX_BYTES` plus one artifact.

To wipe the cache, remove the volume or the cache folder. The App downloads again what it needs from GitHub.
