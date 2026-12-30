---
title: 隱私與資料
description: 託管版 pixsame GitHub App 會儲存什麼、存在哪裡、存多久。沒有資料庫。
order: 15
reviewed: false
---

# 隱私與資料

這一頁說明的是位於 `github.pixsame.com` 的託管版 App，內容依據程式碼實際的行為撰寫。[隱私權政策](/privacy)是 pixsame.com 與本 App 的法律文本。本頁提供技術細節。

## 會儲存什麼

- **沒有資料庫。** App 不保留帳號，也不保留歷史紀錄。
- **artifact 檔案存放在伺服器的磁碟上。** 只保留 artifact 中的 `.json` 和 `.png` 檔案，讓影像連結持續有效，也讓核准時能讀取影像。zip 檔在解壓縮後就會立刻刪除。
- **每次下載後保留 24 小時**，總量最多 1 GiB。之後開啟的連結會重新下載 artifact，24 小時重新計算。快取滿了以後，最舊的 artifact 會先被移除。快取每小時清理一次。
- **沒有誰開啟了影像的清單。** App 自己不做記錄，只在記憶體中使用用戶端位址來限制請求頻率。不過伺服器的請求日誌包含該位址，見下方「日誌」。
- **伺服器的營運日誌**：它處理過的事件、儲存庫名稱、執行 ID 和錯誤。日誌中不含影像。下面的章節說明 setup 頁面和 Marketplace 事件會增加哪些內容。

## 影像連結

報告中的縮圖由 App 透過會過期的簽章連結提供。App 設定了連結的有效期限，最長 14 天。你可以在[設定](/docs/integrations/github-app-config)中用 `imageTtlDays` 縮短它。

- 這些連結是**簽章過的，不是加密的**。連結中帶有安裝 ID、擁有者、儲存庫、執行 ID、artifact ID 和檔案路徑，任何拿到連結的人都能讀到這些資訊。簽章只能防止內容被竄改。
- 任何拿到連結的人，在連結過期前都能開啟那張影像。分享 Pull Request 時請留意這一點。
- 快取的檔案被清掉之後，較舊的連結仍然有效：只要 GitHub 還保留著 artifact，App 就會重新從 GitHub 下載。artifact 的保留期限由你的儲存庫設定。超過之後，連結會回應 `410` 和一張預留位置影像。
- GitHub 會透過自己的影像代理來顯示影像，代理可能基於自身用途保留一份副本。App 無法刪除那份副本，連結過期也不會移除它。

## App 在 GitHub 上讀取與寫入什麼

- 它會讀取它所回報的執行的 artifact、Pull Request、`.github/pixsame.yml`（來自儲存庫，或來自組織的 `.github` 儲存庫），以及按下核准的人是否有寫入權限。
- 它會寫入檢查、每個 Pull Request 一則留言、表情回應，以及核准的提交。該提交的作者是按下核准的人，使用的是他的 GitHub 名稱和 no-reply 信箱。

完整的權限清單請見[安全性與權限](/docs/integrations/github-app-security)。

## setup 頁面

安裝 App 之後，GitHub 可能會把你帶到 App 伺服器上的 `/setup`。只有伺服器設定了 GitHub 用戶端 ID 和機密時，這個頁面才會開啟。它用來確認這個安裝屬於你：

- 你透過 GitHub（OAuth）登入。App 會設定一個名為 `pixsame_setup` 的 cookie，有效時間 10 分鐘，內含一個隨機的 state 值和安裝 ID。
- App 用你的使用者權杖向 GitHub 發出三次呼叫：`/user`、`/user/installations` 和 `/user/marketplace_purchases`。接著撤銷該權杖。權杖不會被儲存。
- 頁面會顯示你的登入名稱、安裝了 App 的帳號，以及 Marketplace 方案（如果有）。

## 日誌

伺服器會寫日誌行。它們不是資料庫，App 也不會再讀回。除了事件、儲存庫名稱、執行 ID 和錯誤之外，日誌還包含：

- **請求：** 時間、方法、被請求的路徑、狀態、回應時間和請求標頭。請求標頭中包含用戶端位址、user agent，在 setup 頁面上還有 `pixsame_setup` cookie。對於影像，路徑中包含簽章連結。App 前面的反向代理會寫一份類似的存取日誌，包含用戶端位址、完整的請求行和 user agent。
- **setup 頁面：** 你的 GitHub 登入名稱、安裝 ID、安裝了 App 的帳號的登入名稱，以及 Marketplace 方案名稱。
- **Marketplace 事件：** 有人購買、變更或取消方案時，App 會記錄動作、帳號的登入名稱、類型和 ID、方案名稱和 ID、生效日期，以及發送者的登入名稱。

日誌依大小輪替，較舊的行會被覆寫。我們的目標是保留不超過 14 天。參見[隱私權政策](/privacy)。

## 敏感的截圖

如果你的截圖含有不能離開自家基礎設施的資料：

- 設定 `images: false`，讓報告只有文字。App 仍然會下載並快取 artifact，因為它要讀取清單，核准時也需要影像，只是不再提供任何影像。
- 或者[自行架設](/docs/integrations/github-app-self-hosting)。這樣檔案就只會留在你自己的伺服器上。
