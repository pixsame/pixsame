---
title: Configure
description: The optional .github/pixsame.yml file of the pixsame GitHub App, with every key and its default.
order: 12
---

# Configure

You need no configuration for the usual setup. To change something, add `.github/pixsame.yml` to your repository. The App reads it from the default branch, so a change counts once it is merged. If the repository has no such file, the App looks for it in the `.github` repository of your organization.

```yaml
# all keys are optional; these are the defaults
version: 1
artifacts: ['**']
perImageChecks: 10
images: true
snapshotDirs: []
```

A file with a wrong value or an unknown key is invalid as a whole. The App then uses the defaults and says so in the report.

## Keys

| Key                 | Default                                           | What it does                                                                                                         |
| ------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `version`           | `1`                                               | Version of this file. `1` is the only one.                                                                           |
| `artifacts`         | `['**']`                                          | Names of the artifacts to read, as globs.                                                                            |
| `manifestGlob`      | `**/visual-regression-manifest{,.*}.json`         | Which files in an artifact are manifests, as a glob.                                                                 |
| `projectRoot`       | `''`                                              | Folder of the manifest in the repository, for manifests that do not say it. Use it in a monorepo.                    |
| `commentCommand`    | `approve-visuals`                                 | Command that approves. The default is `/approve-visuals`. `/pixsame approve` always works.                           |
| `snapshotDirs`      | `[]`                                              | Folders baselines may be written to, for example `['cypress/e2e']`. Empty means no limit besides the built-in rules. |
| `perImageChecks`    | `10`                                              | How many failing screenshots get their own check with an **Approve** button. `0` turns them off.                     |
| `images`            | `true`                                            | `false` makes the report text only. The App then serves no images.                                                   |
| `imageTtlDays`      | `14`                                              | Days an image link works. The server can cap it.                                                                     |
| `maxCommentEntries` | `20`                                              | How many failing screenshots show images in the comment. The rest are in a collapsed list.                           |
| `checkName`         | `pixsame`                                         | Name of the summary check. Per-screenshot checks are named `<checkName>: <screenshot>`.                              |
| `commitMessage`     | `test: approve visual baselines ({count} images)` | Message of the approval commit. Placeholders: `{count}`, `{names}`, `{user}`, `{run}`.                               |

## When to set what

- Screenshots with sensitive content: set `images: false`. See [Privacy and data](/docs/integrations/github-app-privacy).
- Several artifacts, only some of them with screenshots: list the names in `artifacts`.
- Baselines in new folders: add the folder to `snapshotDirs`. Then "Approve all" also covers new baselines there. See [Review and approve](/docs/integrations/github-app-review).
- Many failing screenshots: raise `perImageChecks` (50 at most).
