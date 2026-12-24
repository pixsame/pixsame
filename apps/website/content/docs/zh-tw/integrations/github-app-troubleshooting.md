---
title: 疑難排解
description: 根據 pixsame GitHub App 發布的訊息，說明常見問題的解決方法。
order: 17
reviewed: false
---

# 疑難排解

## 沒有檢查，也沒有留言

請依序確認：

1. App 已安裝在這個儲存庫上。請檢查你的帳號或組織的安裝設定。
2. 工作流程是在 `pull_request`、`pull_request_target` 或 `push` 時執行，而且沒有被略過或取消。
3. 這次執行屬於一個**開啟中**的 Pull Request。App 會忽略已關閉和已合併的。
4. 工作流程有上傳 artifact。請見[設定你的工作流程](/docs/integrations/github-app-workflow)。
5. 所有截圖都通過了。此時 App 只發布檢查，不發布留言，除非 Pull Request 上已有報告留言。請查看該提交的檢查。

## 檢查顯示「No visual regression manifest found」

這個檢查是中性的，文字中會說明原因：

- **沒有符合的工作流程 artifact。** 你的 `artifacts` 設定與 artifact 名稱不符，或是工作沒有上傳任何東西。artifact 也可能已經過期，請檢查你儲存庫中 artifact 的保留期限。
- **沒有檔案符合** `manifestGlob`。清單必須和影像一起上傳。請檢查上傳步驟的 `path`。

## 「Could not be read」

報告中提到有一份清單無法讀取。App 只接受完全符合的一種格式版本。請更新負責寫出清單的外掛。舊版外掛使用的舊 `version: 1` 格式清單無法讀取，請改用 `@pixsame` 外掛。

## 有 artifact 被略過

報告中寫著「over the download budget」。同一次執行的所有 artifact 合計最大 256 MiB。放不進剩餘額度的 artifact 會被略過。請只上傳清單和快照資料夾。

## 報告中沒有影像

- [設定](/docs/integrations/github-app-config)中設了 `images: false`。
- 在 artifact 中找不到影像。請和清單在同一個步驟中上傳，這樣它們相對於清單的位置才會保留。
- 設定檔無效。報告會顯示「Config `.github/pixsame.yml` is invalid」，而 App 改用了預設值。

## 影像無法載入

- **連結過期。** 連結最多有效 14 天。連結無效或過期時會回應 `401`。重新執行一次就會得到新的連結。
- **`410` 和空白的預留位置影像。** GitHub 已經沒有這個 artifact 了。請重新執行工作流程。
- **`429`。** 同一個位址在短時間內發出太多請求。請稍等一下。
- **`503`。** 伺服器正忙於下載。請稍後再試。

## 核准被拒絕

App 會回覆原因：

- **Needs write access。** 只有擁有寫入權限的人才能核准。
- **The report is for another commit。** 分支已經前進。請等最新一次執行的報告。
- **The workflow run was re-run。** 請從最新一次嘗試的報告核准。
- **There is no report yet。** 請等到這次執行被回報，或使用檢查上的 **Refresh report**。
- **The artifacts are gone。** 請重新執行工作流程。
- **The pull request is from a fork。** App 無法推送到 fork。
- **留言後沒有任何反應。** 指令必須是留言中第一個非空白行，例如 `/pixsame approve`。
- **No such screenshot，或名稱符合多個。** 請從報告中複製名稱。有多個目標時請使用完整名稱，例如 `` `name (linux / chrome)` ``。
- **「Approval failed」。** 提交可能沒有成功。請使用 **Refresh report**，然後再試一次。

## 有一張截圖沒有被核准

**Approve all** 提交了部分影像、卻沒提交其他影像時，回覆中會逐一列出原因：

- 沒有截圖的資料夾中的新基準：請用名稱核准，見[審閱與核准](/docs/integrations/github-app-review)；
- 路徑在 `snapshotDirs` 之外、位於以點開頭的資料夾，或因其他原因被拒絕：見[安全性與權限](/docs/integrations/github-app-security)；
- artifact 中已經沒有 `.actual.png`、影像不是有效的 PNG，或是與清單中的雜湊值不符；
- 基準的位置上是符號連結、子模組或資料夾；
- 一次核准的截圖超過 200 張；
- 已經核准過：基準的位元組完全相同。

## 還是無法解決？

摘要檢查和留言的結尾都會列出 App 所執行的版本，例如 `pixsame · deployed 3bbb4b8`。檢查「No visual regression manifest found」沒有這一行。當你[聯絡我們](/contact)或在[儲存庫](https://github.com/pixsame/pixsame/issues)開 issue 時，請附上這段資訊。
