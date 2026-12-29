---
title: analysis 套件
description: '`@pixsame/analysis`：以文字說明失敗的截圖比對中有什麼改變，沒有模型，也沒有網路。'
order: 6
reviewed: false
---

# analysis 套件

`@pixsame/analysis` 會說明失敗的截圖比對中有什麼改變：變更區域、版面位移、是否像算繪雜訊、一句話，以及一個讓同一處變更在多張截圖中歸為一組的鍵。Cypress、Playwright 和 Vitest 外掛都使用它，並把結果記錄在[清單](/docs/reference/manifest)的 `extra.pixsame.analysis` 下。它目前是 0.x 版，因此 API 在 1.0 之前可能還會變動。您可以直接使用這個套件來建立自己的轉接器或工具。

- 安裝、API 以及判斷方式都在[產品頁面](/products/analysis)。
- [清單](/docs/reference/manifest)頁面說明一次執行會記錄什麼，以及規格在哪裡。
