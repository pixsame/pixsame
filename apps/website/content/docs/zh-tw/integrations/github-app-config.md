---
title: 設定
description: pixsame GitHub App 選用的 .github/pixsame.yml 檔案，列出每個鍵和它的預設值。
order: 12
reviewed: false
---

# 設定

一般情況下不需要任何設定。想調整時，在你的儲存庫中加入 `.github/pixsame.yml`。App 會從預設分支讀取這個檔案，所以修改要合併之後才會生效。如果儲存庫中沒有這個檔案，App 會到你組織的 `.github` 儲存庫中尋找。

```yaml
# 所有鍵都是選用的；以下是預設值
version: 1
artifacts: ['**']
perImageChecks: 10
images: true
snapshotDirs: []
```

檔案中只要有一個值錯誤或出現未知的鍵，整個檔案就視為無效。這時 App 會改用預設值，並在報告中說明。

## 鍵

| 鍵                  | 預設值                                            | 作用                                                                           |
| ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| `version`           | `1`                                               | 此檔案的版本。目前只有 `1`。                                                   |
| `artifacts`         | `['**']`                                          | 要讀取的 artifact 名稱，用 glob 表示。                                         |
| `manifestGlob`      | `**/visual-regression-manifest{,.*}.json`         | artifact 中哪些檔案是清單，用 glob 表示。                                      |
| `projectRoot`       | `''`                                              | 清單在儲存庫中的資料夾，用於清單本身沒有記錄的情況。monorepo 請用這個。        |
| `commentCommand`    | `approve-visuals`                                 | 用來核准的指令。預設是 `/approve-visuals`，`/pixsame approve` 一律可用。       |
| `snapshotDirs`      | `[]`                                              | 允許寫入基準的資料夾，例如 `['cypress/e2e']`。留空表示除了內建規則外沒有限制。 |
| `perImageChecks`    | `10`                                              | 多少張失敗的截圖會有自己的檢查和 **Approve** 按鈕。`0` 表示關閉。              |
| `images`            | `true`                                            | `false` 會讓報告只有文字，App 也不再提供任何影像。                             |
| `imageTtlDays`      | `14`                                              | 影像連結的有效天數。伺服器可以設定上限。                                       |
| `maxCommentEntries` | `20`                                              | 留言中有多少張失敗的截圖會顯示影像，其餘放在收合的清單裡。                     |
| `checkName`         | `pixsame`                                         | 摘要檢查的名稱。每張截圖的檢查名稱為 `<checkName>: <screenshot>`。             |
| `commitMessage`     | `test: approve visual baselines ({count} images)` | 核准提交的訊息。可用的佔位符：`{count}`、`{names}`、`{user}`、`{run}`。        |

## 什麼情況設定什麼

- 截圖含有敏感內容：設定 `images: false`。請見[隱私與資料](/docs/integrations/github-app-privacy)。
- 有多個 artifact，但只有部分含截圖：在 `artifacts` 中列出名稱。
- 基準放在新的資料夾：把該資料夾加入 `snapshotDirs`。這樣「Approve all」也會涵蓋那裡的新基準。請見[審閱與核准](/docs/integrations/github-app-review)。
- 失敗的截圖很多：調高 `perImageChecks`（最多 50）。
