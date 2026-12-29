---
reviewed: false
source: a7c7af187f7e6e03
---

## 快速开始

### 安装

本插件需要 Node.js 20.9 或更高版本。您可以使用自己常用的包管理器安装本库：

```bash
# npm
npm install --save-dev @pixsame/cypress-plugin-visual-regression-diff

# yarn
yarn add -D @pixsame/cypress-plugin-visual-regression-diff

# pnpm
pnpm add -D @pixsame/cypress-plugin-visual-regression-diff
```

接下来，需要在两处引入本库：

- 首先，在 support 文件中（默认位于 `cypress/support/index.js`）：

```ts
// typescript / ES6
import '@pixsame/cypress-plugin-visual-regression-diff';

// javascript
require('@pixsame/cypress-plugin-visual-regression-diff');
```

- 其次，在 `cypress.config.js`（或 `cypress.config.ts`）中：

```ts
// typescript / ES6
import { defineConfig } from 'cypress';
import { initPlugin as initVisualRegressionPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';

export default defineConfig({
  // initPlugin 必须在实际使用它的配置块（e2e 或 component）中调用
  e2e: {
    setupNodeEvents(on, config) {
      initVisualRegressionPlugin(on, config);
    },
  },
  component: {
    setupNodeEvents(on, config) {
      initVisualRegressionPlugin(on, config);
    },
  },
});
```

就这么简单。接下来请看[用法](#usage)一节，了解如何使用本库。

## 用法

安装完成后，在测试中这样写即可使用：

```ts
cy.get('.an-element-of-your-choice').matchImage();
```

如果想对整个页面截图：

```ts
cy.matchImage();
```

`matchImage` 命令会截取一张截图，并与上一次运行生成的图片进行比对。一旦出现回归，测试将失败，并显示一个「See comparison」按钮，点击即可查看问题所在。

## 示例

安装时仍有问题？可以看看[本仓库的 examples 目录](https://github.com/pixsame/pixsame/tree/main/examples)，了解如何在您项目的 Cypress e2e 测试或组件测试环境中使用本插件。

## 自动清理未使用的图片

视觉回归插件生成的截图中，有些可能已经不再被任何测试使用，把它们清理掉会很有用。
通过 expose 变量开启此功能，即可释放存储空间 🚀：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionCleanupUnusedImages=true"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress run --env "pluginVisualRegressionCleanupUnusedImages=true"
```

## 运行清单（CI 集成）

每次运行都会写出一个 JSON 清单，列出每一次 `matchImage` 比较：它来自哪个测试、结果、差异比例，以及基线、`.actual.png` 和 `.diff.png` 文件的路径，还有运行发生的位置（CI 提供方、仓库、提交、拉取请求）。PR 评论、审查看板和审批机器人等 CI 工具会在 Cypress 结束后读取它。

该格式是开放的、与运行器无关的标准，文档位于 [visual-regression.dev/manifest](https://visual-regression.dev/manifest)。[`visual-regression-manifest`](https://www.npmjs.com/package/visual-regression-manifest) 包提供 JSON Schema、类型、读取器、写入器和合并器，请基于它构建工具，而不是基于本插件。

默认情况下，文件会放在其他 Cypress 产物旁边，路径为 `<screenshotsFolder>/visual-regression-manifest.<testingType>.json`。请将它与快照目录一起作为 CI 产物上传。若要写到别处或关闭它，请使用 `pluginVisualRegressionManifestPath`（`false` 表示关闭）：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionManifestPath=reports/visual-regression.json"
# Cypress <15.10 (deprecated in 15.10, removed in 16)
npx cypress run --env "pluginVisualRegressionManifestPath=false"
```

如果同时运行 e2e 和组件测试并使用自定义路径，请自行在路径中包含测试类型；否则两次运行会互相覆盖对方的文件。

## 配置

插件可以通过以下方式配置：

- 将配置对象作为参数传给 `matchImage` 命令：

```ts
cy.matchImage({
  // 截图配置，会原样传给 Cypress 的 screenshot 方法：https://docs.cypress.io/api/cypress-api/screenshot-api#Arguments
  // 默认值：{ }
  screenshotConfig: {
    blackout: ['.element-to-be-blackouted'],
  },
  // pixelmatch 选项，参见：https://www.npmjs.com/package/pixelmatch#pixelmatchimg1-img2-output-width-height-options
  // 默认值：{} - 即 pixelmatch 的默认值，尤其是 includeAA: false（抗锯齿边缘像素不计为差异）
  diffConfig: {
    threshold: 0.01,
  },
  // 基线图片缺失时是否自动创建
  // 默认值：true
  createMissingImages: false,
  // 是否自动更新图片——在 CI 中很有用
  // - true：不做比对，直接覆盖所有基线图片（最快）
  // - 'failures-only'：先比对，仅当差异超过阈值时才更新基线
  // - false：从不自动更新基线图片
  // 默认值：false
  updateImages: true,
  // 存放截图的目录路径
  // 相对路径以项目根目录为基准解析
  // 支持绝对路径（unix 和 windows 系统均可）
  // 插件会根据操作系统对路径分隔符做规范化，请始终使用 / 作为分隔符，例如 windows 盘符写法：C:/my-directory/nested
  // 路径中可以使用以下变量：
  // - {spec_path} - 从项目根目录到当前 spec 文件所在目录的相对路径（例如 `/src/components/my-tested-component`）；必须单独占据一个完整的路径段
  // - {platform} - `{os}-{browser}`，例如 `linux-chrome`、`darwin-electron`、`win32-firefox`
  // - {os} - Cypress.platform：`linux`、`darwin` 或 `win32`
  // - {browser} - Cypress 运行该 spec 所用的浏览器（Cypress.browser.name）：未指定 `--browser` 时为 `electron`，否则为 `chrome`、`firefox`、`edge` 等
  // {platform}、{os} 和 {browser} 也可以作为路径段的一部分（`shots-{platform}`）；`matchAgainstPath` 永远不会被展开
  // 可用它们将不同操作系统/浏览器的基线分开存放，参见下文 "Per-platform baselines"
  // 默认值：'{spec_path}/__image_snapshots__'
  imagesPath: 'this-might-be-your-custom/maybe-nested-directory',
  // 差异超过该阈值时测试失败
  // 默认值：0.01
  maxDiffThreshold: 0.1,
  // 当比较发现差异时，描述发生了什么变化，例如 "One element moved down by 40 px. Changed: added div.promo "Free shipping"."
  // 这句话会附在失败信息末尾，显示在审查轮播中，并记录到运行清单里
  // 它不会改变比较是否通过
  // 为了指出具体元素，插件会把页面布局的快照（元素边框、文本、每个元素外观的哈希；6 到 40 KB）
  // 存入每张基准 PNG 中。它覆盖视口截图、能放进窗口的整页截图，以及能放进窗口的元素；
  // 更高的截图由 Cypress 分段拼接而成，对它们仍只按像素分析
  // 在此之前生成的基准图仍然可用，并会在下次被 `updateImages` 替换时获得快照
  // 一次运行遇到这样的基准图时会提示一次，审查轮播中也会显示一行说明；`npx pixsame baselines --update` 可补上快照
  // 默认值：true
  analysis: false,
  // 强制将缩放比例设为 "1"
  // 可解决在 Mac Retina 等高分屏上截图被放大 2 倍的问题
  // 默认值：true
  forceDeviceScaleFactor: false,
  // 应用确定性渲染预设，参见下文 "Reducing cross-OS rendering noise"
  // 在单次调用中，它只控制为截图注入页面的 CSS（光标、动画、滚动条）；
  // 浏览器开关是进程级的，由全局选项 pluginVisualRegressionDeterministicRendering 决定
  // 默认值：true
  deterministicRendering: false,
  // 用于生成图片文件名的标题
  // 默认值：Cypress.currentTest.titlePath（即您的测试标题）
  title: `${Cypress.currentTest.titlePath.join(' ')} (${Cypress.browser.displayName})`,
  // 指定一张自定义图片的路径用于比对
  // 而不是与上一次运行生成的图片进行比对
  // 默认值：undefined
  matchAgainstPath: '/path/to/reference-image.png',
});
```

- 通过[全局 expose 配置](https://on.cypress.io/expose)（Cypress 15.10+）。配置键名与上面配置对象的键名相同，只是加上了 `pluginVisualRegression` 前缀，例如：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionUpdateImages=true,pluginVisualRegressionDiffConfig={\"threshold\":0.01}"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress run --env "pluginVisualRegressionUpdateImages=true,pluginVisualRegressionDiffConfig={\"threshold\":0.01}"
```

多个选项请放在同一个参数里，用逗号分隔。如果 `--expose`（或 `--env`）重复出现，Cypress 只会保留最后一个。

```ts
// cypress.config.ts（Cypress 15.10+）
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionUpdateImages: true,
    pluginVisualRegressionDiffConfig: { threshold: 0.01 },
  },
});
```

```ts
// cypress.config.ts（Cypress <15.10，新版本中已弃用）
import { defineConfig } from 'cypress';

export default defineConfig({
  env: {
    pluginVisualRegressionUpdateImages: true,
    pluginVisualRegressionDiffConfig: { threshold: 0.01 },
  },
});
```

更多设置 expose 变量的方式[请参考这里](https://on.cypress.io/expose)。

## 按平台区分基线

Chrome 会把文字光栅化交给操作系统处理，因此同一个页面在 macOS、Linux 和 Windows 上永远不会渲染出逐字节完全一致的结果，而不同浏览器之间又存在额外的差异。因此，在开发者的 Mac 上录制的基线很少能与 Linux CI 任务对同一页面截取的截图相匹配。`imagesPath` 支持三个令牌（token），用于将不同平台的基线分开存放，而不是让它们互相覆盖：

| 令牌         | 展开为                                                                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `{os}`       | `Cypress.platform`：`linux`、`darwin` 或 `win32`                                                                                       |
| `{browser}`  | `Cypress.browser.name`，即 Cypress 运行该 spec 所用的浏览器：未传入 `--browser` 时为 `electron`，否则为 `chrome`、`firefox`、`edge` 等 |
| `{platform}` | `{os}-{browser}`，例如 `linux-chrome`、`darwin-electron`                                                                               |

每张截图都由 Cypress 驱动的浏览器截取，因此 `{browser}` 就是那个浏览器；不带 `--browser` 的 `cypress run` 使用 Electron，这就是为什么目录名是 `darwin-electron` 而不是 `darwin-chrome`——除非 CI 传入了 `--browser chrome`。

这些令牌是可选启用的：默认的 `imagesPath` 仍为 `{spec_path}/__image_snapshots__`，即所有人共用一套基线。当每次运行都在相同的操作系统和浏览器上进行（例如在容器内，参见 FAQ），或者剩余的差异仍低于您的 `maxDiffThreshold` 时，这就是正确的布局。要按平台拆分，请全局添加该令牌：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{platform}"
# Cypress <15.10（在 15.10 中已废弃，16 中移除）
npx cypress run --env "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{platform}"
```

```ts
// cypress.config.ts（Cypress 15.10+；在 Cypress <15.10 上请使用 `env` 而不是 `expose`）
export default defineConfig({
  expose: {
    pluginVisualRegressionImagesPath:
      '{spec_path}/__image_snapshots__/{platform}',
  },
});
```

```
cypress/e2e/__image_snapshots__/
├── darwin-electron/   # 在 Mac 上运行 `cypress open` 时写入的内容
│   └── home page renders_#0.png
└── linux-chrome/      # 您的 CI 任务写入的内容
    └── home page renders_#0.png
```

拆分之后需要决定的事项：

- **提交哪些基线。** 大多数团队只提交 CI 平台的基线，并将本地基线排除在 git 之外，这样每位开发者都有自己的一套基线，又不会污染仓库：

  ```gitignore
  # 忽略除 CI 生成的平台目录之外的所有平台目录
  **/__image_snapshots__/*/
  !**/__image_snapshots__/linux-chrome/
  ```

  此后，新的 CI 基线需要在 CI 上生成并从那里提交（或从 PR 中批准，参见[运行清单](#run-manifest-ci-integration)）。

- **只按浏览器或只按操作系统拆分。** 单独使用 `{browser}` 或 `{os}`，例如 `{spec_path}/__image_snapshots__/{browser}`。

- **清理功能会删除其他平台的基线。** `pluginVisualRegressionCleanupUnusedImages` 会在整个项目中查找插件生成的 PNG 文件，它对平台一无所知：在 `darwin-electron` 上运行时，会把 `linux-chrome/` 下的每个文件都视为未使用并删除。在存放了多个平台目录的机器上（开发者的 checkout 加上已提交的 CI 基线正是这种情况）请保持它关闭，只在仅存放单一平台基线的地方启用它，通常就是生成这些基线的 CI 任务。如果不小心触发了，可以用 `git checkout -- <folder>` 恢复被删除的目录。

未来的方向：[#212](https://github.com/FRSOURCE/cypress-plugin-visual-regression-diff/issues/212) 的计划是一个渲染器，无论 Cypress 在哪里运行，都在一个固定版本的 Docker 镜像中生成像素，从而从根本上消除本地与 CI 图片之间的漂移。届时 `{browser}` 指的是渲染器的浏览器，而不是 Cypress 驱动的浏览器；`{platform}` 仍然有用，但用途是区分多个被渲染的浏览器，而不是处理本地与 CI 之间的漂移。清单已经同时记录了这两方面：`platform` 是测试运行的位置，`renderer` 是像素的来源。

## 批量审查模式

批量审查模式（Batch Review Mode）**默认启用**。它让您可以完整跑完整个测试套件，而不会在第一个视觉差异失败处停下。所有失败的快照会被收集起来，在测试结束后通过一个交互式审查界面展示，让您可以批量通过或跳过这些变更。

### 有头模式（非 CI 环境）下的额外功能

Cypress 测试运行器右下角会出现一个悬浮操作按钮（FAB）。测试运行过程中：

- 每当某次 `matchImage()` 调用的差异超过阈值，FAB 上的计数徽标会加一，而不是立即抛出错误。
- 所有测试结束后，会抛出一个包含失败总数的错误。
- 点击 FAB 会打开一个轮播面板，您可以逐一并排审查每个失败的快照（新图 vs 旧图），然后选择**替换**基线或**跳过**该变更。

![批量审查模式演示](https://raw.githubusercontent.com/pixsame/pixsame/main/assets/batch-review-mode.gif)

> 注意：在 `@pixsame/cypress-plugin-visual-regression-diff` 第 2 版之前，批量审查模式是可选启用的。如果您从 4.x 升级，请参阅[迁移指南](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#frsource-4x---pixsame-2x)。

### 如何禁用

批量审查模式是一个全局选项（不能直接传给 `matchImage`）。如需恢复为在第一次不匹配时立即让 `matchImage()` 失败，请将 `pluginVisualRegressionBatchReviewMode` 键设为 `false`：

```bash
# Cypress 15.10+
npx cypress open --expose "pluginVisualRegressionBatchReviewMode=false"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress open --env "pluginVisualRegressionBatchReviewMode=false"
```

```ts
// cypress.config.ts（Cypress 15.10+）
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionBatchReviewMode: false,
  },
});
```

```ts
// cypress.config.ts（Cypress <15.10，新版本中已弃用）
import { defineConfig } from 'cypress';

export default defineConfig({
  env: {
    pluginVisualRegressionBatchReviewMode: false,
  },
});
```

### 审查已通过的图片

与基线有差异但仍在 `maxDiffThreshold` 范围内的图片不会导致测试失败，但同样会被收集。轮播面板中有一个 **Show passing** 复选框，勾选后即可浏览这些图片（每张都带有 `passed` 标记），并同样可以替换它们的基线，例如用来消除逐渐累积的细微偏差。

该复选框默认不勾选。可通过 `pluginVisualRegressionBatchReviewModeShowPassingImages` 键将其设为默认勾选：

```bash
# Cypress 15.10+
npx cypress open --expose "pluginVisualRegressionBatchReviewModeShowPassingImages=true"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress open --env "pluginVisualRegressionBatchReviewModeShowPassingImages=true"
```

```ts
// cypress.config.ts（Cypress 15.10+）
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionBatchReviewModeShowPassingImages: true,
  },
});
```

在运行器中切换该复选框的状态会记录在浏览器的 local storage 中，后续运行时将优先于配置中的值。

## Reducing cross-OS rendering noise

浏览器会把文字光栅化交给操作系统处理（macOS 上是 CoreText，Windows 上是 DirectWrite，Linux 上是 FreeType），因此同一个页面在开发者的笔记本和 Linux CI 机器上永远不会渲染出逐字节完全一致的结果。插件无法彻底消除这种差异，但 `deterministicRendering` 预设（默认启用）可以去掉其中产生于浏览器内部的那部分噪声：

- **Chrome、Chromium、Edge** 启动时会带上 `--font-render-hinting=none --disable-font-subpixel-positioning --disable-lcd-text --force-color-profile=srgb --disable-gpu`（文字不使用操作系统 hinting 和子像素技巧，不做色彩管理，使用 CPU 光栅化），无头模式下还会加上 `--hide-scrollbars`。该列表以 `DETERMINISTIC_RENDERING_CHROMIUM_ARGS` 之名从 `@pixsame/cypress-plugin-visual-regression-diff/constants` 导出。
- **Firefox** 会设置 `gfx.webrender.software` 偏好项（CPU 渲染）。Firefox 没有跨平台的字体 hinting 开关，因此不同操作系统之间的文字仍可能存在差异。
- **所有浏览器**：在 `matchImage` 截图期间，会向被测页面注入一个 `<style>` 元素，用于隐藏文本光标、禁用 CSS 过渡、动画和平滑滚动，并隐藏滚动条。截图完成后立即移除。
- 比对时会以 `includeAA: false` 运行 `pixelmatch`，因此抗锯齿边缘像素会被检测出来，不计入差异。

该预设无法解决的问题：各操作系统上字体文件和回退字体不同（典型的 Arial 与 Liberation Sans 问题）、emoji 字体、WebKit 和 Firefox 的文字光栅化，以及 WebGL 绘制的图像。对于这些情况，请为每个平台各保留一份基线（参见 `title` 和 `imagesPath` 选项，以及关于浏览器名称的 FAQ 条目），或者在与 CI 相同的环境中生成基线。

**Electron** 会忽略插件设置的开关。请改为通过环境变量传入这些开关：

```bash
ELECTRON_EXTRA_LAUNCH_ARGS="--font-render-hinting=none --disable-font-subpixel-positioning --disable-lcd-text --force-color-profile=srgb --disable-gpu --hide-scrollbars" npx cypress run
```

**WebGL**：`--disable-gpu` 可能导致依赖 WebGL 的页面无法获得渲染上下文。要么禁用该预设，要么在您自己的 `before:browser:launch` 处理函数中加入 `--use-gl=angle --use-angle=swiftshader`（较新的 Chrome 还需要 `--enable-unsafe-swiftshader`），并通过 [`cypress-on-fix`](https://github.com/bahmutov/cypress-on-fix) 将其与插件自带的处理函数组合起来。

**截图钩子**：插件会为它拍摄的每张截图传入自己的 `onBeforeScreenshot` 和 `onAfterScreenshot`。通过 `screenshotConfig` 传入的钩子仍会被调用；通过 `Cypress.Screenshot.defaults()` 全局设置的钩子则不会。

要全局关闭该预设（浏览器开关和 CSS）：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionDeterministicRendering=false"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress run --env "pluginVisualRegressionDeterministicRendering=false"
```

```ts
// cypress.config.ts（Cypress 15.10+）
import { defineConfig } from 'cypress';

export default defineConfig({
  expose: {
    pluginVisualRegressionDeterministicRendering: false,
  },
});
```

要保留浏览器开关，只对单张截图跳过 CSS（例如您想捕获的正是动画的结束状态）：

```ts
cy.matchImage({ deterministicRendering: false });
```

## 常见问题

### 为什么截图与我 Cypress 配置中设置的 `viewport` 不一致？

Cypress 的截图默认不会按视口尺寸裁剪。您可以这样修改此行为：

- 全局修改，更改默认截图配置：`Cypress.Screenshot.defaults({ capture: 'viewport' });`
- 局部修改，将截图配置直接传给 `.matchImage` 命令：`cy.matchImage({ screenshotConfig: { capture: 'viewport' } });`

### 升级本插件版本后，我所有的基线图片都被自动更新了，这是为什么？

有时我们需要对图片比对或图片生成算法做破坏性变更。为了让您的升级过程尽可能顺畅，插件会自动更新您的基线图片。升级插件后，只需把这些图片提交到仓库即可！

### `cypress run` 和 `cypress open` 生成的截图不一样，该怎么解决？

这通常是无头模式和有头模式之间设备像素比（device pixel ratio）不同导致的。使用 `forceDeviceScaleFactor` 选项将缩放比例统一为 `1`：

```ts
cy.matchImage({ forceDeviceScaleFactor: true });
```

或者通过 expose 变量全局设置：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionForceDeviceScaleFactor=true"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress run --env "pluginVisualRegressionForceDeviceScaleFactor=true"
```

如果视口尺寸差异持续存在，可以考虑在 `setupNodeEvents` 中显式设置浏览器窗口大小（通过 [`cypress-on-fix`](https://github.com/bahmutov/cypress-on-fix) 将其与插件自带的 `before:browser:launch` 处理函数组合起来）：

```ts
on('before:browser:launch', (browser, launchOptions) => {
  if (browser.family === 'chromium' && browser.isHeadless) {
    launchOptions.args.push('--window-size=1280,720');
  }
  return launchOptions;
});
```

如果两次运行发生在不同的操作系统上（macOS 笔记本与 Linux CI 机器），剩余的差异来自字体渲染。参见 [Reducing cross-OS rendering noise](#reducing-cross-os-rendering-noise)。

### 如何与其他同样在 `setupNodeEvents` 中注册事件的 Cypress 插件一起使用？

Cypress 每个事件只支持一个处理函数。如果多个插件注册了同一个事件（例如 `after:screenshot`），只有最后注册的那个会被调用。要安全地组合多个插件，请使用 [`cypress-on-fix`](https://github.com/bahmutov/cypress-on-fix)：

```ts
import { defineConfig } from 'cypress';
import { initPlugin as initVisualRegressionPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';
import fix from 'cypress-on-fix';

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      const fixedOn = fix(on);
      initVisualRegressionPlugin(fixedOn, config);
      // 在此处使用 fixedOn 注册其他插件
    },
  },
});
```

### 如何与 mochawesome 或其他会内嵌截图的报告工具集成？

本插件将基线图片存放在默认的 `cypress/screenshots/` 目录之外。而有些报告工具（如 `cypress-mochawesome-reporter`）要求截图位于该目录下。

可以使用 `processImgPath` task 钩子控制截图文件的存放位置。在 `setupNodeEvents` 中调用 `initPlugin` 之后覆盖它：

```ts
setupNodeEvents(on, config) {
  initVisualRegressionPlugin(on, config);

  // 覆盖路径处理函数，让报告工具能够访问到截图
  on('task', {
    'cp-visual-regression-diff-processImgPath': ({ path }: { path: string }) => {
      // 返回一个新路径；返回原路径则保持默认行为
      return path;
    },
  });
}
```

### 如何让任何视觉差异（无论多小）都导致测试失败？

将 `maxDiffThreshold` 设为 `0`：

```ts
cy.matchImage({ maxDiffThreshold: 0 });
```

或者通过 expose 变量全局设置：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionMaxDiffThreshold=0"
# Cypress <15.10（15.10 起已弃用，16 中移除）
npx cypress run --env "pluginVisualRegressionMaxDiffThreshold=0"
```

### 为什么图片比对成功后实际截图会被删除？

当图片匹配时，`.actual.png` 文件只是临时文件，比对完成后会被清理，只保留基线图片（无后缀）。这样可以避免存储冗余文件。

当图片不匹配时，`.actual.png` 文件会被保留，并且携带与基线图片相同的插件元数据。您可以放心地将它重命名或复制覆盖到基线图片上（例如在 CI 任务中用更新后的基线创建一个 Pull Request）——插件会将其视为最新的基线，下次运行时不会重新生成。

如果您需要让实际截图对报告工具（例如 `cypress-mochawesome-reporter`）保持可访问，请使用 `processImgPath` task 钩子来控制截图的存放位置。参见[如何与 mochawesome 或其他会内嵌截图的报告工具集成？](#how-do-i-integrate-with-mochawesome-or-other-reporters-that-embed-screenshot-images)

### 如何去掉截图文件名中的空格？

截图文件名来自 Cypress 测试标题，其中可能包含空格。如果想使用不含空格的文件名，可以在每次调用 `matchImage` 时传入自定义的 `title` 选项：

```ts
cy.matchImage({ title: 'my-screenshot-without-spaces' });
```

如需对所有 `matchImage` 调用全局生效，可以在 support 文件（`cypress/support/commands.ts`）中覆盖该命令：

```ts
Cypress.Commands.overwrite('matchImage', (originalFn, subject, options = {}) =>
  originalFn(subject, {
    title: Cypress.currentTest.titlePath.join(' ').replace(/\s+/g, '-'),
    ...options,
  }),
);
```

### 测试标题很长时会怎样？

文件名是 `<title>_#<n>.png`，每次比较都会先在旁边写入 `<title>_#<n>.actual.png`。ext4 接受最长 255 字节的文件名；NTFS 和 APFS 接受 255 个 UTF-16 单元，能容纳的字符数不会更少。因此，超过 244 字节（UTF-8 字节，不是字符）的名称在所有系统上都按同一方式缩短：标题中放得下的开头部分，然后是 `~` 和整个标题的 SHA-256 的 8 位十六进制数字，最后是计数器，例如 `a very long title … that goes~3f9c2a1b_#0.png`。

同一个标题总是得到同一个名称，开头相同的两个长标题会得到不同的哈希。244 字节及以下的名称不会改动。只缩短文件名，不缩短 `imagesPath` 中的文件夹。在 Windows 上，这么长的路径可能超过 260 个字符，Git 只有在设置 `git config core.longpaths true` 后才能处理。

在此之前，更长的名称只在 macOS 和 Windows 上、且标题含多字节字符时可用。已经以这种名称存在的基线会保留原名称，在 Linux 上仍会像以前一样失败；要得到短名称，请在那里删除它。使用该标题的新截图会得到短名称。

### 如何在图片文件名中包含浏览器名称（用于跨浏览器测试）？

在 `imagesPath` 中使用 `{browser}` 令牌；它会展开为渲染该截图的浏览器名称（`chrome`、`firefox`、`electron` 等）：

```ts
cy.matchImage({ imagesPath: '{spec_path}/__image_snapshots__/{browser}' });
```

或者全局设置：

```bash
# Cypress 15.10+
npx cypress run --expose "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{browser}"
# Cypress <15.10（在 15.10 中已废弃，16 中移除）
npx cypress run --env "pluginVisualRegressionImagesPath={spec_path}/__image_snapshots__/{browser}"
```

这样每个浏览器都会有独立的图片目录（`__image_snapshots__/chrome/`、`__image_snapshots__/firefox/`）。关于同时按操作系统拆分的 `{platform}` 和 `{os}`、应提交哪些目录，以及为什么在存放了多个浏览器目录的机器上必须保持 `pluginVisualRegressionCleanupUnusedImages` 关闭（它会删除其他浏览器的基线），请参见[按平台区分基线](#per-platform-baselines)。

### 如何生成一份同时展示基线、差异和实际截图的 HTML 报告？

本插件在 Cypress 界面中内置了视觉比对浮层：在失败的测试上点击「See comparison」，即可并排查看基线、差异和实际截图。

如需用于 CI 或便于分享的 HTML 报告，可以与 [`cypress-mochawesome-reporter`](https://www.npmjs.com/package/cypress-mochawesome-reporter) 之类的报告工具集成。配置细节参见[如何与 mochawesome 或其他会内嵌截图的报告工具集成？](#how-do-i-integrate-with-mochawesome-or-other-reporters-that-embed-screenshot-images)。
