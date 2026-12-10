---
title: Migrate from @frsource
description: Move from @frsource/cypress-plugin-visual-regression-diff to @pixsame/cypress-plugin-visual-regression-diff in one step.
order: 3
---

# Migrate from @frsource

## Why the package moved

The plugin started life as `@frsource/cypress-plugin-visual-regression-diff`. It's now in the [pixsame](https://github.com/pixsame) organization, next to the manifest format and the other tools, and is published as `@pixsame/cypress-plugin-visual-regression-diff`. The old name is frozen. No more releases go there, so fixes only reach you once you switch.

## What changes

That depends on the version you are leaving.

### From 4.x

Only the name. `@pixsame` 1.0.0 is the exact code of `@frsource` 4.3.0, so your baseline images, configuration and `cy.*` commands keep working as they are.

### From 3.x or older

The name, plus the upgrade to 4.x, which changed four things:

- Baseline files are named `name_#0.png`, where 3.x wrote `name #0.png`. The plugin does not find baselines under the old name and creates new ones without telling you.
- The `imagesDir` option is gone. `imagesDir: 'snaps'` becomes `imagesPath: '{spec_path}/snaps'` (as a plugin option: `pluginVisualRegressionImagesPath`).
- 4.x needs Cypress 13 or newer.
- On Cypress 15.10 or newer, plugin options are read from `expose`, no longer from `env`. Move every `pluginVisualRegression*` key from `env`, `cypress.env.json` and `--env` to `expose`, or the plugin ignores them. The [migration guide](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#40x---41x) has the details.

The migrate command below renames the baselines and lists the rest.

## Use the migrate command

The last `@frsource` releases ship a command that does the rename for you. It walks every `package.json` below the current directory and swaps the dependency, rewrites imports and type references in your config and support files, then reinstalls with whichever package manager it finds:

```bash
npx @frsource/cypress-plugin-visual-regression-diff@latest migrate
```

Keep the `@latest`. Without it `npx` runs the copy installed in your project, and versions before 4.3 have no `migrate` command.

Before it writes anything it prints the files it's about to touch and waits for a yes.

| Flag           | What it does                          |
| -------------- | ------------------------------------- |
| `--dry-run`    | Only list the files that would change |
| `--yes`        | Skip the question (required in CI)    |
| `--no-install` | Skip the install step                 |

In a project on 3.x or older the command does three more things. It renames every baseline that 3.x wrote, along with the `.actual` and `.diff` files next to it, and leaves alone both images the plugin did not write and a baseline whose new name is already taken. It lists the places that use `imagesDir` and the lines that set `pluginVisualRegression*` keys, which you then edit yourself. And if your Cypress is older than 13, it stops before writing anything.

After the upgrade, the first passing run writes every baseline again in the 4.x format, so expect all of them to show as modified in git.

If you already renamed the package by hand, you can still run the command: it renames the baselines that 3.x left behind.

## Prefer to do it by hand?

Swap the package, then search and replace the name in your imports:

```bash
npm uninstall @frsource/cypress-plugin-visual-regression-diff
npm install --save-dev @pixsame/cypress-plugin-visual-regression-diff
```

```diff
-import '@frsource/cypress-plugin-visual-regression-diff';
+import '@pixsame/cypress-plugin-visual-regression-diff';
-import { initPlugin } from '@frsource/cypress-plugin-visual-regression-diff/plugins';
+import { initPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';
```

If the package is listed in `compilerOptions.types` of a `tsconfig.json`, rename it there too, or `tsc` will complain about a type definition it can't find.

Coming from 3.x or older, also make the four changes described above by hand.
