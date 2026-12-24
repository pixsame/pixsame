---
title: 審閱與核准
description: 在 Pull Request 上用按鈕或留言核准變更過的截圖，以及 App 在提交前會檢查什麼。
order: 13
reviewed: false
---

# 審閱與核准

核准的意思是：新的截圖是正確的，請把它變成基準。App 會把該次執行的 `.actual.png` 影像複製到基準檔案上，再提交到 Pull Request 的分支。過程中不會重新繪製任何東西，你看到的影像就是進入 git 的影像。

## 用按鈕

- 檢查 `pixsame` 上有 **Approve all** 和 **Refresh report**。
- 每張失敗的截圖都有自己的檢查 `pixsame: <screenshot>`，上面有 **Approve**。這些檢查最多為 `perImageChecks` 張截圖而建立，預設是 10 張。

## 用留言

在 Pull Request 上留言。指令必須是留言中第一個非空白行：

```text
/pixsame approve
```

這會核准所有需要處理的項目。如果只想核准其中一些，請照報告中的樣子，用反引號加上它們的名稱：

```text
/pixsame approve `home page renders_#0` `nav_#0`
```

同一個名稱對應到多個目標時，請加上目標：`` `name (linux / chrome)` ``。`/approve-visuals` 也可以用，你以 `commentCommand` 設定的指令同樣可以。

App 開始處理時會用 👀 回應，提交完成後是 🚀，無法完成時是 😕，並附上原因。

## 接下來會發生什麼

App 會在分支上用一個提交涵蓋所有核准的影像，作者就是按下核准的人。這個提交會再次觸發你的工作流程，下一份報告會顯示結果。如果某張截圖的位元組和基準完全相同，就會被略過，所以再按一次不會有任何效果。

## 誰可以核准

只有對儲存庫有寫入權限的人。機器人不行。請見[安全性與權限](/docs/integrations/github-app-security)。

## App 拒絕的情況

- **分支已經前進。** 一份報告只屬於一次執行和一個提交。有新的提交進來時，請等新的報告。重新執行工作流程也一樣：請從最新一次嘗試的報告核准。
- **來自 fork。** App 會回報來自 fork 的 Pull Request，但無法推送到 fork。請自行把 `.actual.png` 檔案複製到基準上。
- **已關閉的 Pull Request。** 沒有什麼可以核准的。
- **新資料夾中的新基準。** 如果資料夾裡還沒有任何 `.png`，其中的新基準不會被納入 **Approve all**，也不會被單純的 `/pixsame approve` 處理。報告中會標示出來。請先確認路徑，再用名稱或它自己的按鈕核准。列在 `snapshotDirs` 中的資料夾不算新資料夾。
- **一次太多。** 一次核准最多處理 200 張截圖。其餘的請用名稱核准。

更多情況請見[疑難排解](/docs/integrations/github-app-troubleshooting)。
