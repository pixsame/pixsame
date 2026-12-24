---
title: Troubleshooting
description: Fixes for the common problems with the pixsame GitHub App, from the messages it posts.
order: 17
---

# Troubleshooting

## No check and no comment

Work through this list:

1. The App is installed on this repository. Check the installation settings of your account or organization.
2. The workflow ran on `pull_request`, `pull_request_target` or `push`, and was not skipped or cancelled.
3. The run belongs to an **open** pull request. The App ignores closed and merged ones.
4. The workflow uploaded an artifact. See [Set up your workflow](/docs/integrations/github-app-workflow).
5. Every screenshot passed. The App then posts the check and no comment, unless the pull request already has a report comment. Look at the checks of the commit.

## The check says "No visual regression manifest found"

The check is neutral and has a reason in its text:

- **No workflow artifact matched.** Your `artifacts` setting does not match the artifact name, or the job uploaded nothing. An artifact can also have expired: check the retention of artifacts in your repository.
- **No file matched** `manifestGlob`. The manifest must be uploaded with the images. Check the `path` of the upload step.

## "Could not be read"

The report notes a manifest it cannot read. The App reads one format version exactly. Update the plugin that writes the manifest. A manifest in the old `version: 1` format of the earlier plugin is not read: update to the `@pixsame` plugin.

## An artifact was skipped

The report says "over the download budget". All artifacts of one run together can be up to 256 MiB. An artifact that does not fit in what is left is skipped. Upload only the manifest and the snapshot folders.

## The report has no images

- `images: false` is set in [the config](/docs/integrations/github-app-config).
- The images were not found in the artifact. Upload them in the same step as the manifest, so that their position relative to the manifest is kept.
- The config file is invalid. The report says "Config `.github/pixsame.yml` is invalid" and the App used the defaults.

## An image does not load

- **Expired link.** Links work for up to 14 days. A link answers `401` when it is invalid or expired. A new run gives new links.
- **`410` and a blank placeholder.** GitHub no longer has the artifact. Run the workflow again.
- **`429`.** Too many requests from one address in a short time. Wait a moment.
- **`503`.** The server is busy downloading. Try again shortly.

## Approval refused

The App replies with the reason:

- **Needs write access.** Only people with write access approve.
- **The report is for another commit.** The branch moved. Wait for the report of the latest run.
- **The workflow run was re-run.** Approve from the report of the latest attempt.
- **There is no report yet.** Wait until the run is reported, or use **Refresh report** on the check.
- **The artifacts are gone.** Run the workflow again.
- **The pull request is from a fork.** The App cannot push to forks.
- **Nothing happens after a comment.** The command must be the first non-empty line of the comment, for example `/pixsame approve`.
- **No such screenshot, or the name matches several.** Copy the name from the report. For several targets use the full name, for example `` `name (linux / chrome)` ``.
- **"Approval failed".** The commit may not have been made. Use **Refresh report**, then try again.

## One screenshot was not approved

When **Approve all** commits some images and not others, the reply lists each one with a reason:

- a new baseline in a folder without screenshots: approve it by name, see [Review and approve](/docs/integrations/github-app-review);
- the path is outside `snapshotDirs`, in a dot folder, or otherwise refused: see [Security and permissions](/docs/integrations/github-app-security);
- the `.actual.png` is not in the artifact any more, or the image is not a valid PNG, or it does not match the hash in the manifest;
- a symlink, a submodule or a folder is in the place of the baseline;
- more than 200 screenshots in one approval;
- already approved: the baseline has the same bytes.

## Still stuck?

The summary check and the comment end with the build the App runs on, for example `pixsame · deployed 3bbb4b8`. The check "No visual regression manifest found" has no such line. Add it when you [write to us](/contact) or open an issue in the [repository](https://github.com/pixsame/pixsame/issues).
