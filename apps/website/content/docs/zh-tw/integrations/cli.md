---
title: pixsame 命令列
description: 'pixsame 命令列：檢視失敗的比對、更新舊的基準，並檢查一次修改讓頁面發生了什麼改變。'
order: 5
reviewed: false
---

# pixsame 命令列

`pixsame` 命令列適用於所有 pixsame 執行器。`review` 會打開上次執行中失敗的比對並取代基準，`baselines` 會更新在記錄頁面版面之前儲存的基準，`snap` 會說明自開始編輯以來頁面發生了什麼改變。它目前是 0.x 版，因此選項在 1.0 之前可能還會變動。

- 安裝、所有指令與選項，以及 `snap` 的結束碼都在[產品頁面](/products/cli)。
- `review` 會讀取執行器寫出的[清單](/docs/reference/manifest)。舊版本儲存的基準仍然可用；請參閱[舊基準](/docs/getting-started/old-baselines)。
