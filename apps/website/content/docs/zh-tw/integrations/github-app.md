---
title: GitHub App
description: 把視覺回歸結果以檢查和留言的形式放到 Pull Request 上，並可一鍵核准基準。
order: 10
reviewed: false
---

# GitHub App

pixsame GitHub App 會把一次 CI 執行產生的截圖顯示在 Pull Request 上。審閱者直接在那裡核准新的基準，不必切換分支，也不必重跑測試。

## 它做什麼

工作流程執行完畢後，App 會：

1. 下載含有[清單](/docs/reference/manifest)和影像的 artifact；
2. 發布一個名為 `pixsame` 的檢查，再為前 10 張失敗的截圖各發布一個附有 **Approve** 按鈕的檢查；
3. 有內容需要查看時，在 Pull Request 上發布一則留言。前 20 張失敗的截圖會顯示舊圖、差異圖和新圖，通過的則收合起來。

全部通過的執行只會得到檢查。如果 Pull Request 上已有報告留言，App 會更新它。

審閱者可以按檢查上的按鈕核准，也可以留言 `/pixsame approve`。之後 App 會把新的基準影像提交到 Pull Request 的分支，提交的作者就是按下核准的那個人。詳情請見[審閱與核准](/docs/integrations/github-app-review)。

## 支援的工具

- [Cypress 外掛](/docs/integrations/cypress-plugin)和 [Playwright 外掛](/docs/integrations/playwright-reporter)：兩者都會寫出清單。
- [Vitest](/docs/integrations/vitest)：即將推出，會寫出相同的清單。
- 任何會寫出[清單](/docs/reference/manifest)的其他工具。

## 安裝

1. 開啟 [GitHub 上的 pixsame App](https://github.com/apps/pixsame)，選擇 **Install**。
2. 選擇你的帳號或組織，再選擇所有儲存庫或只選部分儲存庫。
3. [設定你的工作流程](/docs/integrations/github-app-workflow)來上傳 artifact。
4. 開啟一個 Pull Request。工作流程執行完畢後，報告就會出現。

託管版 App 執行於 `github.pixsame.com`，免費使用。你也可以[自行架設](/docs/integrations/github-app-self-hosting)。

## 接下來

- [設定你的工作流程](/docs/integrations/github-app-workflow)
- [設定](/docs/integrations/github-app-config)
- [審閱與核准](/docs/integrations/github-app-review)
- [安全性與權限](/docs/integrations/github-app-security)
- [隱私與資料](/docs/integrations/github-app-privacy)
- [疑難排解](/docs/integrations/github-app-troubleshooting)
