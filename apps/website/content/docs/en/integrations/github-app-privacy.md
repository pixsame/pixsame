---
title: Privacy and data
description: What the hosted pixsame GitHub App stores, where, and for how long. No database.
order: 15
---

# Privacy and data

This page describes the hosted App at `github.pixsame.com`. It follows what the code does. The [privacy policy](/privacy) covers pixsame.com.

## What is stored

- **No database.** The App keeps no accounts and no history.
- **Artifact files on the server's disk.** Only the PNG and JSON files of the artifact are kept, so that image links keep working and approvals can read the images. The zip is deleted as soon as it is unpacked.
- **For 24 hours** after the download, and at most 1 GiB in total. When the cache is full, the oldest artifacts go first. The cache is swept every hour.
- **Nothing else.** The App does not record who opens an image. It uses the address of a client only to limit the request rate, in memory.
- **Operational logs** of the server: the events it handled, repository names, run ids and errors. They contain no images.

## Image links

The thumbnails in the report are served by the App through signed links that expire. The App sets the lifetime, 14 days at most. You can shorten it with `imageTtlDays` in [the config](/docs/integrations/github-app-config).

- The links are **signed, not encrypted**. They carry the installation id, owner, repository, run id, artifact id and file path, and anyone who has the link can read them. The signature only stops changes.
- Anyone who has a link can open that image until it expires. Share the pull request accordingly.
- After the cached files are gone, an older link still works: the App downloads the artifact from GitHub again, as long as GitHub still keeps it. The retention of artifacts is set in your repository. After that the link answers `410` with a placeholder image.
- GitHub shows the images through its own image proxy, which may keep a copy for its own purposes. The App cannot delete that copy, and an expired link does not remove it.

## What the App reads and writes on GitHub

- It reads the artifacts of the runs it reports on, the pull request, `.github/pixsame.yml`, and whether a person who approves has write access.
- It writes check runs, one comment per pull request, reactions, and the approval commit. The author of that commit is the person who approved, with their GitHub name and no-reply address.

The full list of permissions is on [Security and permissions](/docs/integrations/github-app-security).

## Sensitive screenshots

If your screenshots show data that must not leave your own infrastructure:

- Set `images: false` for a text-only report. The App still downloads and caches the artifact, because it reads the manifest and needs the images for an approval. It only serves no images.
- Or [run your own instance](/docs/integrations/github-app-self-hosting). Then the files stay on your own server.
