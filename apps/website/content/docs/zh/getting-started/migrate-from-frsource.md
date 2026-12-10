---
title: 从 @frsource 迁移
description: 一步完成从 @frsource/cypress-plugin-visual-regression-diff 到 @pixsame/cypress-plugin-visual-regression-diff 的迁移。
order: 3
reviewed: false
---

# 从 @frsource 迁移

## 为什么要迁移包

这个插件最初以 `@frsource/cypress-plugin-visual-regression-diff` 的名字发布。现在它归属于 [pixsame](https://github.com/pixsame) 组织，与清单格式及其他工具放在一起，以 `@pixsame/cypress-plugin-visual-regression-diff` 的名字发布。旧名字已经冻结。那边不会再有新版本，所以只有切换过来，修复才能到您手上。

## 实际变了什么

这取决于您当前使用的版本。

### 从 4.x 迁移

只有名字。`@pixsame` 1.0.0 就是 `@frsource` 4.3.0 的代码原封不动，所以基线图片、配置和 `cy.*` 命令都照常工作。

### 从 3.x 或更早版本迁移

除了名字，还要升级到 4.x，它改了四件事：

- 基线文件命名为 `name_#0.png`，而 3.x 写的是 `name #0.png`。插件找不到旧名字的基线，会在不提示的情况下生成新的。
- `imagesDir` 选项已移除。`imagesDir: 'snaps'` 要改成 `imagesPath: '{spec_path}/snaps'`（作为插件选项时是 `pluginVisualRegressionImagesPath`）。
- 需要 Cypress 13 或更高版本。
- 在 Cypress 15.10 及更高版本上，插件选项从 `expose` 读取，不再从 `env` 读取。请把所有 `pluginVisualRegression*` 键从 `env`、`cypress.env.json` 和 `--env` 移到 `expose`，否则插件会忽略它们。详情见[迁移指南](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#40x---41x)。

下面介绍的 migrate 命令会重命名基线，并把其余几项列出来。

## 使用 migrate 命令

`@frsource` 的最后几个版本自带一条命令，替您完成重命名。它会遍历当前目录下的每个 `package.json` 并替换依赖项，改写配置文件和 support 文件中的导入语句与类型引用，然后用它找到的包管理器重新安装：

```bash
npx @frsource/cypress-plugin-visual-regression-diff@latest migrate
```

请保留 `@latest`。不加的话，`npx` 会运行项目里已安装的那一份，而 4.3 之前的版本没有 `migrate` 命令。

在写入任何内容之前，它会先打印出将要改动的文件，然后等您点头。

| 参数           | 作用                             |
| -------------- | -------------------------------- |
| `--dry-run`    | 仅列出将被修改的文件             |
| `--yes`        | 跳过确认提问（在 CI 中必须使用） |
| `--no-install` | 跳过安装步骤                     |

在使用 3.x 或更早版本的项目中，这条命令还会做三件事：

- 重命名 3.x 写下的每个基线，连同旁边的 `.actual` 和 `.diff` 文件。不是插件生成的图片不会动，新名字已被占用的基线也不会动。
- 列出用到 `imagesDir` 的位置，以及设置 `pluginVisualRegression*` 键的行。这些需要您自己修改。
- 如果您的 Cypress 低于 13，会在写入任何内容之前停下。

升级之后，第一次通过的测试运行会按 4.x 的格式把每个基线重新写一遍，所以它们在 git 里都会显示为已修改。

如果您已经手动改过包名，仍然可以运行这条命令：它会重命名 3.x 留下的基线。

## 想手动迁移？

两步。先替换依赖包，然后在导入语句里查找替换包名：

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

一个常被漏掉的地方：如果某个 `tsconfig.json` 的 `compilerOptions.types` 里列出了这个包，那里也要改名，否则 `tsc` 会抱怨找不到类型定义。

如果是从 3.x 或更早版本迁移，上面提到的四项变更也需要手动完成。
