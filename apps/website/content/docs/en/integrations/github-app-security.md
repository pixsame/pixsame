---
title: Security and permissions
description: What the pixsame GitHub App can do in your repository, why it asks for each permission, and which checks guard an approval.
order: 14
---

# Security and permissions

## Permissions

| Permission    | Access | Why                                                        |
| ------------- | ------ | ---------------------------------------------------------- |
| Actions       | Read   | List and download the workflow artifacts of a run.         |
| Checks        | Write  | Post the check runs, with their buttons.                   |
| Contents      | Write  | Read the baselines and commit approved ones to the branch. |
| Pull requests | Write  | Post the report comment and react to approve comments.     |
| Metadata      | Read   | Required by GitHub for every App.                          |

The App listens to these events: `workflow_run`, `check_run`, `issue_comment` and `pull_request`.

The App has no access to your secrets and does not run your code. It reads the PNG and JSON files of an artifact and nothing else from it.

## Who can approve

Only people with admin, maintain or write access to the repository. A bot cannot approve.

## What an approval can write

An artifact comes from CI, so anyone who can change a workflow controls what is in it. The App therefore checks every approval:

- It writes only `.png` files, and only to the baseline path of the manifest inside your repository.
- It refuses paths in dot folders such as `.github/`, in `node_modules`, with `..` segments, with backslashes, or with names that are reserved on Windows.
- It refuses to replace a symlink, a submodule or a folder.
- With `snapshotDirs` set, it writes only below those folders.
- It checks that the image is a well-formed PNG, and that it matches the hash in the manifest when the manifest has one.
- A new baseline in a folder without screenshots is not part of **Approve all**. You approve it by name.
- Approval is bound to the exact run and commit of the report. If the branch has moved, the App refuses.
- The App never force-pushes. One approval is one commit with at most 200 images.

Forks: the App cannot push to a fork, so it only reports.

## Reporting a problem

Found a security problem? See the [security policy](https://github.com/pixsame/pixsame/blob/main/SECURITY.md) of the repository.
