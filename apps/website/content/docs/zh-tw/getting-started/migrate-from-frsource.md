---
title: 從 @frsource 遷移
description: 一步就能從 @frsource/cypress-plugin-visual-regression-diff 換到 @pixsame/cypress-plugin-visual-regression-diff。
order: 3
reviewed: false
---

# 從 @frsource 遷移

## 套件為什麼搬家

這個外掛一開始叫 `@frsource/cypress-plugin-visual-regression-diff`。現在它搬進了 [pixsame](https://github.com/pixsame) 組織，和 manifest 格式以及其他工具放在一起，以 `@pixsame/cypress-plugin-visual-regression-diff` 的名稱發佈。舊名稱已經凍結，不會再有新版本發到那裡，所以你得切換過來才拿得到修正。

## 實際上改了什麼

這要看你目前用的是哪個版本。

### 從 4.x 遷移

只有名字。`@pixsame` 1.0.0 就是 `@frsource` 4.3.0 一模一樣的程式碼，所以基準影像、設定和 `cy.*` 指令都照常運作。

### 從 3.x 或更舊的版本遷移

除了名字，還要升級到 4.x，它改了四件事：

- 基準影像檔名是 `name_#0.png`，而 3.x 寫的是 `name #0.png`。外掛找不到舊檔名的基準影像，會不經提示就產生新的。
- `imagesDir` 選項已移除。`imagesDir: 'snaps'` 要改成 `imagesPath: '{spec_path}/snaps'`（作為外掛選項時是 `pluginVisualRegressionImagesPath`）。
- 需要 Cypress 13 或更新的版本。
- 在 Cypress 15.10 及更新的版本上，外掛選項是從 `expose` 讀取，不再從 `env` 讀取。請把所有 `pluginVisualRegression*` 鍵從 `env`、`cypress.env.json` 和 `--env` 移到 `expose`，否則外掛會忽略它們。細節請見[遷移指南](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#40x---41x)。

下面介紹的 migrate 指令會重新命名基準影像，並把其餘幾項列出來。

## 使用 migrate 指令

最後幾個 `@frsource` 版本內建了一個指令，可以替你完成更名。它會走過目前目錄底下所有的 `package.json` 並換掉相依套件，改寫你 config 與 support 檔案中的 import 與型別參照，然後用它找到的套件管理工具重新安裝：

```bash
npx @frsource/cypress-plugin-visual-regression-diff@latest migrate
```

請保留 `@latest`。少了它，`npx` 會執行專案裡已安裝的那一份，而 4.3 之前的版本沒有 `migrate` 指令。

在寫入任何東西之前，它會先印出準備動到的檔案，等你說好。

| 旗標           | 作用                       |
| -------------- | -------------------------- |
| `--dry-run`    | 只列出會被修改的檔案       |
| `--yes`        | 略過詢問（在 CI 中為必要） |
| `--no-install` | 略過安裝步驟               |

在使用 3.x 或更舊版本的專案中，這個指令還會做三件事：

- 重新命名 3.x 寫下的每個基準影像，連同旁邊的 `.actual` 和 `.diff` 檔案。不是外掛產生的影像不會動，新檔名已被占用的基準影像也不會動。
- 列出用到 `imagesDir` 的位置，以及設定 `pluginVisualRegression*` 鍵的那幾行。這些要由你自己修改。
- 如果你的 Cypress 比 13 舊，會在寫入任何東西之前停下。

升級之後，第一次通過的測試執行會用 4.x 的格式把每個基準影像重寫一遍，所以它們在 git 裡都會顯示為已修改。

如果你已經手動改過套件名稱，還是可以執行這個指令：它會重新命名 3.x 留下的基準影像。

## 想自己手動處理？

兩步。先換掉套件，再把 import 裡的名稱搜尋取代：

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

有一個地方常被漏掉：如果你在某個 `tsconfig.json` 的 `compilerOptions.types` 裡列了這個套件，那裡也要改名，不然 `tsc` 會抱怨找不到型別定義。

如果是從 3.x 或更舊的版本遷移，上面提到的四項變更也要手動完成。
