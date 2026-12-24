---
title: GitHub App
description: Visual regression results as a check and a comment on the pull request, and one-click baseline approval.
order: 10
---

# GitHub App

The pixsame GitHub App shows the screenshots of a CI run on the pull request. A reviewer approves the new baselines there, without checking out the branch or running the tests again.

## What it does

When a workflow run finishes, the App:

1. downloads the artifact with the [manifest](/docs/reference/manifest) and the images;
2. posts a check run named `pixsame`, plus a check with an **Approve** button for each of the first 10 failing screenshots;
3. posts one comment on the pull request when something needs a look. The first 20 failing screenshots show the old, diff and new image. Passed ones are collapsed.

A run where everything passes gets the check only. If the pull request already has a report comment, the App updates it.

A reviewer approves with a button on a check, or by commenting `/pixsame approve`. The App then commits the new baseline images to the pull request branch. The person who approved is the author of the commit. More in [Review and approve](/docs/integrations/github-app-review).

## Works with

- [Cypress plugin](/docs/integrations/cypress-plugin) and [Playwright plugin](/docs/integrations/playwright-reporter): both write the manifest.
- [Vitest](/docs/integrations/vitest): coming. It will write the same manifest.
- Any other tool that writes the [manifest](/docs/reference/manifest).

## Install

1. Open the [pixsame App on GitHub](https://github.com/apps/pixsame) and choose **Install**.
2. Pick your account or organization, then all repositories or only some.
3. [Set up your workflow](/docs/integrations/github-app-workflow) to upload the artifact.
4. Open a pull request. The report appears when the workflow run finishes.

The hosted App runs at `github.pixsame.com` and is free. You can also [run your own](/docs/integrations/github-app-self-hosting).

## Next

- [Set up your workflow](/docs/integrations/github-app-workflow)
- [Configure](/docs/integrations/github-app-config)
- [Review and approve](/docs/integrations/github-app-review)
- [Security and permissions](/docs/integrations/github-app-security)
- [Privacy and data](/docs/integrations/github-app-privacy)
- [Troubleshooting](/docs/integrations/github-app-troubleshooting)
