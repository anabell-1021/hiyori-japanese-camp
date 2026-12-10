# 日和 Hiyori | 20 天日文口說集訓

V1.5 初版：保留 V1.4 教材、SRS、六種複習、互斥默背、Light/Dark 和原有語音，新增 Supabase 帳號同步。

## 部署
1. Supabase SQL Editor 執行 `supabase/001_learning_state.sql`，確認成功。
2. Authentication 建立自己的 Email/password 帳號，確認 Email 已驗證。關閉 Allow new users to sign up 與 anonymous sign-ins。不要提交帳密。
3. GitHub Pages 使用 main / root；先在 dev 本機測試。初次登入時如雲端沒有資料，可選擇匯入此裝置訪客資料。其他裝置登入同一帳號，會讀取既有雲端資料，不會自動覆蓋。
4. 首次登入前請先從管理頁下載完整備份。若使用舊備份，先還原到訪客模式，確認紀錄，再登入並選擇匯入。雲端已有資料時，勿直接還原舊備份覆蓋。

## 同步行為
- 每個帳號一份版本化 JSONB 快照，RLS 限制本人存取，anon 無表權限。前端只持有 Publishable Key。
- 修改後自動上傳，回到網站及每 30 秒檢查雲端；練習／編輯中不自動切換資料。也可手動同步。
- 上傳使用 revision 條件，兩裝置版本不一致即停止同步，保留本機，先備份再讀取雲端。尚無逐筆自動合併。避免同裝置多分頁同時編輯。
- 訪客與登入帳號快取分離。已登入的開啟頁面離線時可暫存；若重開網站時 SDK 或 Auth 無法載入，可能退回訪客模式，需連網重整後再練習。
- Supabase JS SDK 由 jsDelivr 載入固定版本 2.89.0；網路或 CDN 不可用時，雲端功能不可用。原有語音仍使用 Web Speech API。
- 私人備份、真實姓名、聯絡資訊、密碼及 secret/service_role key 不可提交公開 Git。登出不等於刪除裝置快取，共用裝置請勿保留個人資料。

## 驗證狀態
JavaScript 語法及模擬 Supabase/LocalStorage 的雙瀏覽器同步流程已測；真正 Auth、RLS、資料庫、PWA 快取與 iPhone 跨裝置需在部署後驗收。
