# 美股羅盤（US Flow HK）

專為 **香港／廣東話及亞太華人** 設計嘅 `$0` 美股宏觀輪動與量化研究網站（Next.js 16 App Router + TypeScript，全站開箱即用，適合零寫 Code 經驗嘅 Solo Indie 創作者 10 分鐘免費推上 GitHub ＋ Vercel 全球公開）。

> 🚀 **想即刻免費上線？** 請直接跟住新手圖文步驟指南：[**`DEPLOY_GUIDE_HK.md`（零寫 Code 10 分鐘 GitHub ＋ Vercel 全球上線教學）**](./DEPLOY_GUIDE_HK.md)

---

## 真實 `$0` 官方公有領域數據源（零 API Key 開箱即用）

本專案透過 [`scripts/sync-free-data.mjs`](./scripts/sync-free-data.mjs)（純 Node 22 內置模組、零第三方付費 API）同步以下美國官方數據至靜態快照 `src/data/live-snapshot.json`，並於首頁提供 `/api/live-macro` 即時重抓功能：

- **US Treasury（美國財政部）**：每日 Par & Real Yield Curve（10Y / 2Y / 3M / 30Y 孳息率、10Y-2Y 利差、10Y 實質利率與盈虧平衡通脹）＋ Fiscal Data API（聯邦公債總額、TGA 財政部現金餘額、平均國債利率）。
- **NY Fed（紐約聯儲 Markets API）**：每日 EFFR 聯邦基金有效利率、FOMC 目標利率區間與 SOFR。
- **FRED 公開 CSV（零 Key 免費下載）**：通脹（Core / Headline CPI）、失業率、聯儲局資產負債表（WALCL）與美元廣義指數（DTWEXBGS），內置版權黑名單自動攔截受限系列（`VIXCLS`、`SP500`、`BAMLH0A0HYM2`）。
- **SEC EDGAR（官方 XBRL CompanyFacts + Submissions + Form 4 XML）**：真實季度營收／利潤／自由現金流（FCF）、最新 10-K / 10-Q / 8-K 官方原文直連，以及 Form 4 高管交易實時申報解析。
- **TradingView 官方免費嵌入 Widget**：大市市值熱力圖與個股即時互動 K 線圖。

---

## 內建 4 大核心頁面

1. **`/`（大市宏觀與輪動工作台）**：第一屏置頂真實官方宏觀氣候條（支援一鍵「即時重抓官方數據」`/api/live-macro`）＋ TradingView 官方市值熱力圖（附 Phase 2 板塊輪動象限預覽），下方配動態 07:30 HKT 晨報速覽、SEC Form 4 真實高管申報雷達及 HKT 催化劑日曆。
2. **`/stock/[ticker]`（個股 30 秒量化體檢）**：保留完整 **6 軸雷達骨架**（Phase 1 點亮 `$0` 官方免費合法軸並標明數據來源分級，支援切換預覽 Phase 2）、TradingView K 線圖、互動式反推 DCF（Reverse-DCF）、SEC 季度財務加速表與官方 10-K/10-Q 直達連結。
3. **`/screener`（講人話量化選股器）**：將廣東話條件編譯成透明可編輯嘅 Filter Chips，走確定性篩選（零 AI 幻覺）。
4. **`/tools/hk-tax`（港人 30% 股息稅 & 愛爾蘭 UCITS 對照鏡）**：即時試算 VOO vs CSPX、QQQ vs CNDX、SCHD vs FUSD、VT vs VWRA 複利差距與 US$60,000 美國遺產稅門檻。

---

## 常用指令（本地開發 & 數據同步）

> 需要 **Node.js 20.9+ / 22 LTS**；無需設定任何 `.env` 環境變數（詳見 [`.env.example`](./.env.example)）。

```bash
# 1. 安裝依賴並啟動本地預覽（http://localhost:3000）
npm install
npm run dev

# 2. 零密鑰同步最新 $0 官方數據至 src/data/live-snapshot.json（兩個指令等價）
npm run sync
# 或
npm run sync:data

# 3. 檢查程式碼規範與正式版建置
npm run lint
npm run build
```

---

## 免費全球上線 ＋ 每日自動更新

- **10 分鐘零寫 Code 上線**：直接睇 [**DEPLOY_GUIDE_HK.md**](./DEPLOY_GUIDE_HK.md)（包含 GitHub Desktop 零打字教學、Vercel 一鍵免費部署、自訂域名、排錯錦囊與香港合規提醒）。
- **每日自動同步數據**：內置 [`.github/workflows/sync-data.yml`](./.github/workflows/sync-data.yml)，逢星期二至六 **香港時間 06:30**（`22:30 UTC` Mon–Fri）自動向美國官方伺服器抓取最新數據並觸發 Vercel 免費重新部署，亦支援喺 GitHub **Actions** 分頁一鍵手動觸發（`workflow_dispatch`），全程 `$0`、無需任何 Secrets。
- **日後擴展資料庫（可選）**：準備加入 Phase 2 歷史數據庫時，可於 [Supabase](https://supabase.com) 或 [Neon](https://neon.tech) 開免費 PostgreSQL，並貼入 [`db/schema.sql`](./db/schema.sql) 一鍵建表。
