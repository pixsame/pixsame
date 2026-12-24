---
title: Review and approve
description: Approve changed screenshots from the pull request with a button or a comment, and what the App checks before it commits.
order: 13
---

# Review and approve

Approving means the new screenshot is correct and becomes the baseline. The App copies the `.actual.png` image of the run over the baseline file and commits it to the pull request branch. Nothing is rendered again, so the image you saw is the image that lands in git.

## With a button

- The check `pixsame` has **Approve all** and **Refresh report**.
- Each failing screenshot has its own check, `pixsame: <screenshot>`, with **Approve**. These checks exist for up to `perImageChecks` screenshots, 10 by default.

## With a comment

Comment on the pull request. The command must be the first non-empty line of the comment:

```text
/pixsame approve
```

This approves everything that needs a look. To approve some, add their names in backticks, as shown in the report:

```text
/pixsame approve `home page renders_#0` `nav_#0`
```

When one name exists for several targets, add the target: `` `name (linux / chrome)` ``. `/approve-visuals` works too, and so does the command you set as `commentCommand`.

The App reacts with 👀 when it starts, 🚀 when it committed and 😕 when it could not. It replies with the reason.

## What happens next

The App makes one commit on the branch with all approved images. Its author is the person who approved. The commit starts your workflow again, and the next report shows the result. A screenshot that already has the same bytes as the baseline is skipped, so a second click does nothing.

## Who can approve

Only people with write access to the repository. Bots cannot. See [Security and permissions](/docs/integrations/github-app-security).

## When the App refuses

- **The branch moved.** A report belongs to one run and one commit. When new commits arrive, wait for the new report. The same goes for a re-run of the workflow: approve from the report of the latest attempt.
- **A fork.** The App reports on pull requests from forks, but it cannot push to them. Copy the `.actual.png` files over the baselines yourself.
- **A closed pull request.** There is nothing to approve.
- **A new baseline in a new folder.** A new baseline in a folder that holds no `.png` yet is left out of **Approve all** and of a bare `/pixsame approve`. The report marks it. Check the path, then approve it by name or with its own button. Folders in `snapshotDirs` do not count as new.
- **Too many at once.** One approval takes up to 200 screenshots. Approve the rest by name.

More cases are in [Troubleshooting](/docs/integrations/github-app-troubleshooting).
