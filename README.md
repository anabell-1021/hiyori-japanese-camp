# 日和 Hiyori | 20 天日文口說集訓

V1.4 公開部署版。保留 49 筆 Day 1 教材、20 天課程地圖、六種複習模式、語音、表格/卡片、互斥默背、Light/Dark、教材管理及 SRS。

## 使用與部署
- 電腦可直接開啟 index.html，建議透過 HTTPS 使用；本機檔案的儲存依瀏覽器而異。
- GitHub Settings → Pages → Deploy from a branch → main / (root) → Save。iPhone Safari 可加入主畫面。
- 設定頁可修改集訓起始日。新使用者從空白複習紀錄開始。
- 管理頁支援 JSON 匯入、匯出及完整備份；相同 ID 更新教材並保留進度。
- 教材與個人紀錄保存在各自瀏覽器，不自動跨裝置同步。語音使用 Web Speech API，音質依裝置；不使用付費 API。

## 檔案
- index.html：網站入口
- css/app.css：樣式、RWD、主題
- js/app.js：教材、語音、複習、儲存與介面
- data/seed.js：公開預載教材及課程地圖
- manifest.webmanifest、sw.js、icons：PWA

## 隱私
公開教材可供任何人閱讀。不要提交私人對話、真實姓名、聯絡資訊、個人學習紀錄、備份或金鑰。個人教材可在網站管理頁本機匯入。線上系統語音可能將文字交由語音供應商處理。
