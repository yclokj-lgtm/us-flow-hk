# 零寫 Code 上線教學：10 分鐘 $0 免費推上 GitHub ＋ Vercel 全球公開（香港創作者版）

呢份指南專為 **完全冇寫 Code 經驗嘅香港 Solo Indie 創作者** 寫。只要跟住以下 3 步撳掣，大概 **10 分鐘** 就可以將你嘅 **美股羅盤（US Flow HK）** 免費放上全球高速網址（香港打開超快），仲會每個美股交易日自動抓取美國官方最新數據——**全程 $0、唔使信用卡、唔使申請 API Key、唔使學寫程式**。

---

## 一眼睇明：10 分鐘 `$0` 全球上線路線圖

成個系統只需要 **2 個免費平台 ＋ 官方免費數據源**，各自職責好清晰：

| 角色 | 工具 / 來源 | 費用 | 佢幫你做啲乜？ |
|---|---|---|---|
| **1. 雲端倉庫 ＋ 自動更新機械人** | **GitHub**（免費帳號） | **$0** | 儲存你嘅網站檔案，並用內置嘅 GitHub Actions 每個交易日自動抓取美國官方最新數據。 |
| **2. 全球網站託管 ＋ 香港高速 CDN** | **Vercel**（Hobby 免費方案） | **$0** | 自動將 GitHub 嘅檔案編成網站，免費送你一個 `https://xxxx.vercel.app` 公開網址同 HTTPS 加密鎖頭；GitHub 一更新，佢自動幫你重新發佈。 |
| **3. 真實官方數據源** | **US Treasury（美國財政部）、NY Fed（紐約聯儲）、FRED 公開 CSV、SEC EDGAR、TradingView Widget** | **$0** | 全部為美國聯邦政府公有領域數據或官方免費嵌入組件，**零 API Key** 直接可用。 |

### 出發前準備清單
- 只需要 **1 個免費 GitHub 帳號**（未有可以去 [github.com](https://github.com) 用電郵 1 分鐘免費註冊）。
- 唔需要信用卡、唔需要買伺服器、唔需要填任何環境變數。

---

## 第一步：將 `/home/antigravity/us-flow-hk` 放上 GitHub（兩條路任揀）

你電腦（或雲端環境）已經準備好完整嘅專案資料夾 `/home/antigravity/us-flow-hk`。而家我哋只需要將佢上傳去你嘅 GitHub 帳號。以下有兩條路，**新手強烈建議揀「路線 A」**。

### 路線 A（最推薦・零打字圖形介面）：用 GitHub Desktop

完全唔使打指令、唔使搞密碼 Token，全部用滑鼠撳掣：

1. 去 [desktop.github.com](https://desktop.github.com) 免費下載並安裝 **GitHub Desktop**。
2. 打開 GitHub Desktop，按 **Sign in to GitHub.com**，用瀏覽器登入你嘅 GitHub 帳號。
3. 在上方選單按 **File → Add Local Repository...**，按 **Choose...** 揀選你電腦上嘅 `us-flow-hk` 資料夾（即 `/home/antigravity/us-flow-hk` 對應嘅本地副本），再按 **Add Repository**。
4. 確認左上角見到 `Current Repository: us-flow-hk` 同 `Current Branch: main`。
5. 按右上角藍色掣 **Publish repository**：
   - **Name**：保持 `us-flow-hk`（或者改成你鍾意嘅英文名，唔好有空格）。
   - **Keep this code private（公開定私人？）**：
     - **取消勾選（Public 公開，最推薦）**：GitHub Actions 每日自動更新數據享有 **無限免費額度**（專案內不含任何私人密碼或信用卡資料，完全安全）。
     - **保持勾選（Private 私人）**：亦可！免費帳號每月仍有 **2,000 分鐘** GitHub Actions 額度，而本網站每日更新只需約 30 秒（一個月用唔夠 15 分鐘），同樣完全免費。
6. 按 **Publish repository**，等幾秒上傳完成！去瀏覽器打開你嘅 GitHub 主頁，就會見到全新嘅 `us-flow-hk` 倉庫。

---

### 路線 B（可選・3 行複製貼上指令）：用 Terminal CLI

如果你本身喺電腦／雲端 Terminal 入面，亦可以直接用 3 行指令推上去：

1. 登入 [github.com](https://github.com) → 按右上角 **`+`** → **New repository**。
2. Repository name 填 `us-flow-hk`，揀 Public 或 Private。
   > **注意**：下面嘅 `Add a README file`、`Add .gitignore`、`Choose a license` **全部唔好勾選**，保持完全空白，然後按 **Create repository**。
3. 在 `us-flow-hk` 資料夾打開 Terminal，將下面 `<你的GitHub用戶名>` 換成你真實嘅 GitHub 用戶名，逐行貼上執行：

```bash
git branch -M main
git remote add origin https://github.com/<你的GitHub用戶名>/us-flow-hk.git
git push -u origin main
```

> **新手認證提點**：GitHub 而家已經停用「直接輸入登入密碼」做 `git push`。如果 Terminal 彈出要求輸入密碼或 Personal Access Token，唔使煩——直接改用上面嘅 **路線 A（GitHub Desktop）** 瀏覽器一鍵登入最省心！

---

## 第二步：Vercel 免費一鍵全球上線（3 分鐘）

檔案上咗 GitHub 之後，接落嚟就係最爽嘅一步——拎網址上線：

1. 去 [vercel.com](https://vercel.com)，按 **Sign Up / Log In** → 揀 **Continue with GitHub**（揀免費 **Hobby Plan**，唔使綁信用卡）。
2. 授權 Vercel 讀取你嘅 GitHub 帳號後，進入控制台（Dashboard），按右上角 **Add New... → Project**。
3. 在 `Import Git Repository` 清單搵到 **`us-flow-hk`**，按右邊黑色 **Import** 掣。
4. 進入設定頁後——**零設定、所有選項全部唔使改！**
   - `Framework Preset`：Vercel 會自動認出 **Next.js**。
   - `Environment Variables`：**完全唔使填**（本專案係 `$0` Zero-Config，開箱即用）。
5. 直接按藍色／黑色 **Deploy** 掣！
6. 等大概 **1 分鐘**，畫面就會出現慶祝煙花 🎉，並畀你一條專屬公開網址（例如 `https://us-flow-hk-xxxx.vercel.app`）。
7. 點擊網址即刻預覽！你可以馬上將條 Link Share 去 **WhatsApp、Telegram、Threads 或 LIHKG**——網站已內置繁體中文 OpenGraph 社交卡片預覽，Share 出去好睇又專業。

---

## 第三步：`$0` 每日自動更新真實數據（完全免人手）

你可能會問：「美債息率、聯儲局利率同 SEC 財報日日都變，係咪要我日日手動更新？」**完全唔使！** 專案已經幫你起好兩層免費自動化機制：

### 1. 每日自動定時更新（GitHub Actions → Vercel 自動重新發佈）
- 專案內置咗 [`.github/workflows/sync-data.yml`](./.github/workflows/sync-data.yml)。
- 每逢 **星期二至星期六香港時間朝早 06:30**（即美股星期一至五收市後 `22:30 UTC`，剛好趕得切 **07:30 HKT 晨報** 前），GitHub 免費雲端會自動執行 `node scripts/sync-free-data.mjs`。
- 佢會自動向 **美國財政部（US Treasury）、紐約聯儲（NY Fed）、FRED 公開 CSV（免 Key）及 SEC EDGAR** 抓取最新官方數據，更新 `src/data/live-snapshot.json`。
- 只要數據有變動，機械人就會自動提交去你嘅 GitHub `main` 分支 → **Vercel 偵測到新提交後自動免費重新部署**，約 1 分鐘後全網讀者就會睇到最新數字！

### 2. 網頁內置「即時重抓官方數據」按鈕
- 首頁宏觀氣候條右上角亦內置咗 **「即時重抓官方數據」** 按鈕，背後連接 `/api/live-macro` 即時向美國官方伺服器拉取最新數字（配合 Vercel 邊緣快取 `s-maxage=3600`，完全唔會寫入硬碟，100% 兼容 Vercel Serverless）。

### 3. 1 鍵手動即時更新教學（唔使開 Terminal）
如果想喺聯儲局議息完或者大公司剛出完 10-Q 財報嗰一刻，即時強制全站重抓一次：
1. 打開你瀏覽器入面嘅 GitHub Repo（`us-flow-hk`）。
2. 按頂部選單嘅 **Actions** 分頁（如果首次使用見到綠色啟用提示，按一下啟用即可）。
3. 在左邊 Workflow 清單點選 **Auto-Sync Official US Data**。
4. 按右邊 **Run workflow** 下拉掣 → 再按綠色 **Run workflow** 掣。
5. 等約 30–60 秒見到綠色剔號 ✅，Vercel 就會緊接住自動重新部署！

### 4. 可選進階設定（1 分鐘加料，唔設都完全 OK）
雖然零設定已經 100% 運作，但如果你將來流量變大，或者想跟足 SEC 官方最佳慣例：
- 去你嘅 GitHub Repo → **Settings → Secrets and variables → Actions → New repository secret**：
  - `SEC_USER_AGENT`：填入 `USFlowHK/1.0 (你自己的Email)`（SEC EDGAR 建議加上聯絡電郵）。
  - `FRED_API_KEY`（可選）：去 [fred.stlouisfed.org](https://fred.stlouisfed.org) 申請嘅免費 API Key（目前預設直接用 FRED 免 Key 公開 CSV，唔填都照常運作）。
- **本地電腦手動更新快照（可選）**：如果你喺自己電腦開 Terminal，執行 `npm run sync` 或 `npm run sync:data` 即可即時更新本地 `src/data/live-snapshot.json`。

---

## 常見新手疑問 & 排錯錦囊（Troubleshooting）

### Q1：喺自己電腦跑 `npm run dev` 報錯？
- **原因**：電腦上嘅 Node.js 版本太舊。本專案用 Next.js 16，需要 **Node.js 20.9+ 或 22 LTS**。
- **解決**：去 [nodejs.org](https://nodejs.org) 下載安裝最新 **22 LTS** 版本即可。（注意：Vercel 雲端同 GitHub Actions 已經自動配好 Node 22，唔受你本地電腦影響。）

### Q2：用 GitHub Desktop 或 `git push` 時出現 `Rejected` / `Fetch first`？
- **原因**：唔係你整壞咗！係因為 **GitHub Actions 每日幫你自動更新咗雲端嘅 `src/data/live-snapshot.json`**，令雲端版本比你電腦新。
- **解決**：以後每次喺電腦改嘢或推上去之前，養成習慣先喺 GitHub Desktop 上方按 **Fetch origin → Pull origin**（如果用 Terminal 就行 `git pull --rebase`），拉返最新數據落嚟再推就搞掂！

### Q3：點解過咗兩個月，自動更新突然停咗？
- **原因**：GitHub 有條防閒置規則——如果一個 Repo 連續 **60 日** 冇任何手動改動，GitHub 會自動暫停定時排程（Cron），並寄 Email 通知你。
- **解決**：去你嘅 GitHub Repo → **Actions** → **Auto-Sync Official US Data** → 按一下 **Enable workflow** 掣，1 秒即刻恢復每日自動同步。

### Q4：Vercel 部署出現紅色 Failed（Build 紅字）點算？點樣 1 秒救返個網？
- **點睇原因**：喺 Vercel 專案點入嗰次紅色嘅 Deployment → 展開 **Build Logs**，睇最底幾行紅字（通常係唔小心改少咗個括號或者改爛 JSON 格式）。
- **放心，壞咗唔會整冧現有網站！** Vercel 只有編譯成功先會切換流量；如果想即刻還原去之前任何一個舊版本，去 **Deployments** 搵返對上一個綠色 **Ready** 版本，按右邊 **`...` → Promote to Production**，1 秒即時還原。

### Q5：想換自己專屬域名（例如 `usflow.hk` 或 `usflow.com`）要幾錢？
- Vercel 綁定自訂域名同 SSL/HTTPS 證書 **完全免費**（你只需自己去 Cloudflare / Namecheap / GoDaddy 買個域名，通常一年幾十至一百蚊港紙）。
- 做法：去 Vercel Project → **Settings → Domains** → 輸入你個域名按 **Add** → 照畫面顯示嘅 `A` 或 `CNAME` 紀錄複製貼上去你域名商嘅 DNS 設定，等 5–15 分鐘就自動開通 HTTPS 鎖頭。

### Q6：香港創作者合規與免責提醒（必讀！）
- **定位守則**：本網站展示嘅全部係美國公開官方數據、財報事實摘要同純數學模型工具，頁尾已經內置 **香港證監會（SFC 第 4 類「就證券提供意見」）及美國 SEC 非投資建議免責聲明**。
- **切勿踩界**：營運社群（Threads / TG / Patreon / 網站）時，請保持客觀數據分析同教學分享，**切勿**向個別用戶提供一對一個人化買賣建議、目標價保證或收費「喊單」服務。
- **日後擴展資料庫（Phase 2 預留）**：而家純靜態快照架構已經夠撐大量訪客兼零維護；將來如果你想加會員系統、歷史資料庫或自訂 Watchlist，隨時可以去 [Supabase](https://supabase.com) 或 [Neon](https://neon.tech) 開一個免費 PostgreSQL，再將專案內已經寫好嘅 [`db/schema.sql`](./db/schema.sql) 複製貼入 SQL Editor 一鍵建表即可升級！
