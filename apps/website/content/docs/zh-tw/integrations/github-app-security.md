---
title: 安全性與權限
description: pixsame GitHub App 能在你的儲存庫中做什麼、為什麼需要每一項權限，以及核准時有哪些檢查把關。
order: 14
reviewed: false
---

# 安全性與權限

## 權限

| 權限          | 存取 | 原因                                    |
| ------------- | ---- | --------------------------------------- |
| Actions       | 讀取 | 列出並下載一次執行的工作流程 artifact。 |
| Checks        | 寫入 | 發布檢查，以及檢查上的按鈕。            |
| Contents      | 寫入 | 讀取基準，並把核准的基準提交到分支。    |
| Pull requests | 寫入 | 發布報告留言，並回應核准的留言。        |
| Metadata      | 讀取 | GitHub 要求每個 App 都必須有。          |

App 會監聽這些事件：`workflow_run`、`check_run`、`issue_comment` 和 `pull_request`。

App 無法存取你的機密，也不會執行你的程式碼。它只讀取 artifact 中的 PNG 和 JSON 檔案，其他一概不碰。

## 誰可以核准

只有對儲存庫擁有 admin、maintain 或 write 權限的人。機器人不能核准。

## 核准能寫入什麼

artifact 來自 CI，所以任何能修改工作流程的人，都能控制其中的內容。因此 App 會檢查每一次核准：

- 它只寫入 `.png` 檔案，而且只寫到清單中指定、位於你儲存庫內的基準路徑。
- 它會拒絕這些路徑：位於 `.github/` 這類以點開頭的資料夾、位於 `node_modules`、含有 `..` 區段、含有反斜線，或使用了 Windows 保留名稱。
- 它不會取代符號連結、子模組或資料夾。
- 設定了 `snapshotDirs` 時，它只會寫入這些資料夾之下。
- 它會檢查影像是格式正確的 PNG；如果清單中有雜湊值，也會檢查是否相符。
- 沒有截圖的資料夾中的新基準，不屬於 **Approve all**，必須用名稱核准。
- 核准會綁定到報告所對應的那次執行和那個提交。如果分支已經前進，App 會拒絕。
- App 絕不會強制推送。一次核准就是一個提交，最多 200 張影像。

fork：App 無法推送到 fork，所以只會回報。

## 回報問題

發現安全性問題嗎？請參考儲存庫的[安全性政策](https://github.com/pixsame/pixsame/blob/main/SECURITY.md)。
