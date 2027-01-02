---
title: Privacy and data
description: What the hosted pixsame GitHub App stores, where, and for how long. No database.
order: 15
englishOnly: true
---

# Privacy and data

This page describes the hosted App at `github.pixsame.com`. It follows what the code does. The [privacy policy](/privacy) is the legal text for pixsame.com and for this App. This page gives the technical detail.

## What is stored

- **No database.** The App keeps no accounts and no history.
- **Artifact files on the server's disk.** Only the `.json` and `.png` files of the artifact are kept, so that image links keep working and approvals can read the images. The zip is deleted as soon as it is unpacked.
- **For 24 hours** after each download, and at most 1 GiB in total. A link opened later downloads the artifact again, and the 24 hours start again. When the cache is full, the oldest artifacts go first. The cache is swept every hour.
- **No list of who opens an image.** The App keeps no record of its own and uses the address of a client in memory only, to limit the request rate. The server's request log does contain the address, see Logs below.
- **Operational logs** of the server: the events it handled, repository names, run ids and errors. They contain no images. The sections below list what the setup page and the Marketplace events add.

## Image links

The thumbnails in the report are served by the App through signed links that expire. The App sets the lifetime, 14 days at most. You can shorten it with `imageTtlDays` in [the config](/docs/integrations/github-app-config).

- The links are **signed, not encrypted**. They carry the installation id, owner, repository, run id, artifact id and file path, and anyone who has the link can read them. The signature only stops changes.
- Anyone who has a link can open that image until it expires. Share the pull request accordingly.
- After the cached files are gone, an older link still works: the App downloads the artifact from GitHub again, as long as GitHub still keeps it. The retention of artifacts is set in your repository. After that the link answers `410` with a placeholder image.
- GitHub shows the images through its own image proxy, which may keep a copy for its own purposes. The App cannot delete that copy, and an expired link does not remove it.

## What the App reads and writes on GitHub

- It reads the artifacts of the runs it reports on, the pull request, `.github/pixsame.yml` (from the repository, or from the `.github` repository of the organization), and whether a person who approves has write access.
- It writes check runs, one comment per pull request, reactions, and the approval commit. The author of that commit is the person who approved, with their GitHub name and no-reply address.

The full list of permissions is on [Security and permissions](/docs/integrations/github-app-security).

## Setup page

After you install the App, GitHub can send you to `/setup` on the App's server. This page is on only when the server has a GitHub client id and secret. It confirms that the installation is yours:

- You sign in with GitHub (OAuth). The App sets a cookie named `pixsame_setup`, which lasts 10 minutes and holds a random state value and the installation id.
- The App uses your user token for three calls to GitHub: `/user`, `/user/installations` and `/user/marketplace_purchases`. Then it revokes the token. The token is not stored.
- The page shows your login, the account the App is installed on and the Marketplace plan, if there is one.

## Logs

The server writes log lines. They are not a database, and the App does not read them back. Besides the events, repository names, run ids and errors, they hold:

- **Requests:** time, method, the path that was requested, status, response time and the request headers. The headers hold the client address, the user agent and, on the setup page, the `pixsame_setup` cookie. For an image, the path contains the signed link. The reverse proxy in front of the App writes an access log that holds no client address, no user agent and no referer: only the host, the time, the method, the path without the query string, the status and the size.
- **Setup page:** your GitHub login, the installation id, the login of the account the App is installed on, and the Marketplace plan names.
- **Marketplace events:** when someone buys, changes or cancels a plan, the App logs the action, the account login, type and id, the plan name and id, the effective date and the login of the sender.

Logs are rotated by size, so old lines are overwritten. We aim to keep them for no more than 14 days. See the [privacy policy](/privacy).

## Sensitive screenshots

If your screenshots show data that must not leave your own infrastructure:

- Set `images: false` for a text-only report. The App still downloads and caches the artifact, because it reads the manifest and needs the images for an approval. It only serves no images.
- Or [run your own instance](/docs/integrations/github-app-self-hosting). Then the files stay on your own server.
