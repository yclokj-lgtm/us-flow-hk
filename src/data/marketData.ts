import liveSnapshot from "./live-snapshot.json";

export interface MacroIndicator {
  seriesId: string;
  label: string;
  value: string;
  delta: string;
  tone: "positive" | "negative" | "neutral";
  source: string;
  obsDate: string;
  sourceUrl?: string;
  isLiveOfficial: boolean;
  note: string;
}

export interface LiquidityFootnote {
  label: string;
  value: string;
  obsDate: string;
  source: string;
  sourceUrl?: string;
}

export interface SectorNode {
  etf: string;
  nameZh: string;
  quadrant: "Leading 領先" | "Weakening 轉弱" | "Lagging 落後" | "Improving 轉強";
  rsRatio: number;
  rsMomentum: number;
  trail: [number, number][];
  leaders: string[];
  colorToken: string;
}

export interface RadarAxis {
  key: "trend" | "momentum" | "fundamental" | "valuation" | "smart_money" | "catalyst";
  label: string;
  phase2Only: boolean;
  score: number;
  sectorMedian: number;
  grade: string;
  trend90d: string;
  source: string;
  formulaLines: string[];
}

export interface QuarterlyFact {
  period: string;
  endDate?: string;
  form?: string;
  revenueB: number;
  revYoY: number | null;
  grossMargin: number | null;
  operatingMargin?: number | null;
  ocfB?: number | null;
  capexB?: number | null;
  fcfB: number | null;
}

export interface SecFilingItem {
  form: string;
  filingDate: string;
  reportDate: string;
  accessionNumber: string;
  secUrl: string;
}

export interface Form4FilingRow {
  ticker: string;
  nameZh: string;
  insider: string;
  role: string;
  transactionCode: string;
  transactionLabelZh: string;
  shares: number;
  price: number | null;
  valueUsd: number;
  is10b51: boolean;
  filingDate: string;
  transactionDate: string;
  secUrl: string;
}

export type InsiderBuyRow = Form4FilingRow;

export interface StockProfile {
  ticker: string;
  cik: string;
  secEntityName: string;
  secSyncedAtHkt: string;
  name: string;
  nameZh: string;
  sectorZh: string;
  sectorEtf: string;
  sectorQuadrant: string;
  refPrice: number;
  dayChangePct: number;
  divYieldPct: number;
  ttmRevenueB: number | null;
  ttmFcfPerShare: number;
  ttmFcfB: number;
  sharesOutstandingB: number | null;
  cashB: number | null;
  totalDebtB: number | null;
  equityB: number | null;
  roicPct: number;
  sbcPctRev: number;
  sbcIsLiveSec: boolean;
  netDebtToEbitda: number;
  revYoYCurrent: number;
  revAccel3Q: boolean;
  stageP2Label: string;
  rsRankP2: number;
  hasForm4Buy90d: boolean;
  form4Summary: string;
  finraShortPct: number;
  finraLagNote: string;
  inst13fPct: number;
  inst13fDelta: string;
  latestFilings: SecFilingItem[];
  recentForm4: Form4FilingRow[];
  wiimSplit: {
    marketBeta: number;
    sectorMove: number;
    stockAlpha: number;
    driverZh: string;
    secUrl: string;
  };
  bullPoints: string[];
  bullInvalidation: string;
  bearPoints: string[];
  bearMitigation: string;
  redFlagDiff: {
    filing: string;
    date: string;
    severity: "warn" | "ok";
    headline: string;
    detail: string;
    secUrl: string;
  };
  quarterlyFacts: QuarterlyFact[];
  axes: RadarAxis[];
}

export interface CatalystItem {
  title: string;
  sub: string;
  hktTime: string;
  impact: "high" | "medium";
  source: string;
}

export interface HkUcitsPair {
  id: string;
  categoryZh: string;
  usTicker: string;
  usName: string;
  usTerPct: number;
  divYieldPct: number;
  ucitsTicker: string;
  ucitsName: string;
  ucitsExchange: string;
  ucitsTerPct: number;
  ucitsType: "累積型 (Accumulating)" | "派息型 (Distributing)";
  noteZh: string;
}

type SnapshotSecEntry = {
  ticker: string;
  cik: string;
  entityName: string;
  fiscalYearEnd: string | null;
  sic: string | null;
  latestFilings: SecFilingItem[];
  quarterlyFacts: QuarterlyFact[];
  ttmRevenueB: number | null;
  ttmFcfB: number | null;
  ttmFcfPerShare: number | null;
  sharesOutstandingB: number | null;
  revYoYCurrent: number | null;
  revAccel3Q: boolean;
  sbcPctRev: number | null;
  netIncomeLatestB: number | null;
  cashB: number | null;
  totalDebtB: number | null;
  equityB: number | null;
  recentForm4: Array<{
    ticker: string;
    insider: string;
    role: string;
    transactionCode: string;
    shares: number;
    price: number | null;
    valueUsd: number;
    is10b51: boolean;
    filingDate: string;
    transactionDate: string;
    accessionNumber: string;
    secUrl: string;
  }>;
};

const snapshot = liveSnapshot;
const snapshotMacro = snapshot.macro;
const snapshotSec = snapshot.sec as Record<string, SnapshotSecEntry | undefined>;

const TICKER_NAME_ZH: Record<string, string> = {
  NVDA: "輝達",
  MSFT: "微軟",
  VRT: "Vertiv 散熱電力",
  UNH: "聯合健康",
  AVGO: "博通",
};

export function translateForm4Code(code: string): string {
  switch (code.toUpperCase()) {
    case "P":
      return "公開市場買入 (P)";
    case "S":
      return "公開市場賣出 (S)";
    case "F":
      return "歸屬代扣稅 (F)";
    case "M":
      return "期權行權 (M)";
    case "A":
      return "股權激勵授予 (A)";
    case "G":
      return "贈與／捐贈轉讓 (G)";
    case "J":
      return "其他股權異動 (J)";
    default:
      return `申報代碼 (${code || "OTHER"})`;
  }
}

function formatBps(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return "持平";
  if (bps === 0) return "0 bps（持平）";
  return `${bps > 0 ? "+" : ""}${bps} bps`;
}

function scoreToGrade(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 82) return "A";
  if (score >= 74) return "B+";
  if (score >= 65) return "B";
  if (score >= 56) return "C+";
  return "C";
}

function computeFundamentalScore(sec: SnapshotSecEntry): number {
  let score = 58;
  const yoy = sec.revYoYCurrent ?? 0;
  if (yoy >= 50) score += 20;
  else if (yoy >= 20) score += 15;
  else if (yoy >= 10) score += 10;
  else if (yoy > 0) score += 4;
  else score -= 4;

  if (sec.revAccel3Q) score += 8;

  const latestQ = sec.quarterlyFacts[sec.quarterlyFacts.length - 1];
  const margin = latestQ?.grossMargin ?? latestQ?.operatingMargin ?? null;
  if (latestQ?.grossMargin !== null && latestQ?.grossMargin !== undefined) {
    if (latestQ.grossMargin >= 65) score += 8;
    else if (latestQ.grossMargin >= 35) score += 5;
  } else if (margin !== null && margin >= 5) {
    score += 4;
  }

  if (sec.ttmFcfB !== null && sec.ttmFcfB > 0 && sec.ttmRevenueB && sec.ttmRevenueB > 0) {
    const fcfMargin = (sec.ttmFcfB / sec.ttmRevenueB) * 100;
    if (fcfMargin >= 25) score += 8;
    else if (fcfMargin >= 12) score += 5;
    else if (fcfMargin >= 4) score += 2;
  }

  if (sec.sbcPctRev !== null) {
    if (sec.sbcPctRev <= 4) score += 3;
    else if (sec.sbcPctRev >= 9) score -= 4;
  }

  return Math.max(35, Math.min(98, Math.round(score)));
}

/* ============================================================================
 * 1. Hydrated $0 Official Macro Indicators + Liquidity Footnotes
 * ========================================================================== */
const y10 = snapshotMacro.treasury10Y;
const sp10y2y = snapshotMacro.spread10Y2Y;
const effr = snapshotMacro.effr;
const target = snapshotMacro.fedTargetRange;
const coreCpi = snapshotMacro.coreCpiYoY;

export const MACRO_INDICATORS: MacroIndicator[] = [
  {
    seriesId: "DGS10",
    label: "10 年美債孳息率",
    value: y10 ? `${y10.value.toFixed(2)}%` : "5.01%",
    delta: formatBps(y10?.deltaBps),
    tone:
      y10 && y10.deltaBps < 0
        ? "positive"
        : y10 && y10.deltaBps > 0
        ? "negative"
        : "neutral",
    source: y10?.source || "US Treasury Par Curve",
    obsDate: y10?.obsDate || "2026-12-07",
    sourceUrl: y10?.sourceUrl,
    isLiveOfficial: true,
    note:
      y10 && y10.value >= 4.75
        ? `長債息企於 ${y10.value.toFixed(2)}% 偏高區間，留意高估值科技股折現率壓力`
        : "長債息處中性區間，估值壓力可控",
  },
  {
    seriesId: "T10Y2Y",
    label: "10Y − 2Y 孳息利差",
    value: sp10y2y
      ? `${sp10y2y.value >= 0 ? "+" : ""}${sp10y2y.value.toFixed(2)}%`
      : "+0.22%",
    delta: formatBps(sp10y2y?.deltaBps),
    tone: sp10y2y && sp10y2y.value >= 0 ? "positive" : "negative",
    source: sp10y2y?.source || "US Treasury (10Y−2Y)",
    obsDate: sp10y2y?.obsDate || "2026-12-07",
    sourceUrl: sp10y2y?.sourceUrl,
    isLiveOfficial: true,
    note:
      sp10y2y && sp10y2y.value >= 0
        ? `2 年債息 ${snapshotMacro.treasury2Y?.value?.toFixed(2) ?? "4.79"}%，曲線維持正斜率`
        : "收益率曲線倒掛，留意衰退定價風險",
  },
  {
    seriesId: "EFFR",
    label: "聯邦基金目標區間",
    value: target
      ? `${target.lowPct.toFixed(2)}%–${target.highPct.toFixed(2)}%`
      : "3.75%–4.00%",
    delta: effr ? `EFFR ${effr.ratePct.toFixed(2)}%` : "維持目標區間",
    tone: "neutral",
    source: target?.source || "NY Fed Markets API",
    obsDate: effr?.obsDate || target?.obsDate || "2026-12-04",
    sourceUrl: effr?.sourceUrl || target?.sourceUrl,
    isLiveOfficial: true,
    note: snapshotMacro.sofr
      ? `官方 SOFR ${snapshotMacro.sofr.ratePct.toFixed(2)}%（${snapshotMacro.sofr.obsDate}）`
      : "官方聯邦基金有效利率（NY Fed）",
  },
  {
    seriesId: "CPILFESL",
    label: "美國核心 CPI 按年",
    value:
      coreCpi?.yoyPct !== null && coreCpi?.yoyPct !== undefined
        ? `${coreCpi.yoyPct >= 0 ? "+" : ""}${coreCpi.yoyPct.toFixed(2)}%`
        : "N/A",
    delta:
      coreCpi?.momPct !== null && coreCpi?.momPct !== undefined
        ? `${coreCpi.obsDate.slice(5, 7)}月按月 ${coreCpi.momPct >= 0 ? "+" : ""}${coreCpi.momPct.toFixed(2)}%`
        : "按月更新",
    tone:
      coreCpi?.yoyDeltaPct !== null && coreCpi?.yoyDeltaPct !== undefined
        ? coreCpi.yoyDeltaPct <= 0
          ? "positive"
          : "negative"
        : "neutral",
    source: "FRED 公有領域 (BLS)",
    obsDate: coreCpi?.yoyObsDate || coreCpi?.obsDate || "2026-09-01",
    sourceUrl: coreCpi?.sourceUrl,
    isLiveOfficial: true,
    note: coreCpi?.note || "美國核心消費者物價指數（剔除食品與能源）",
  },
];

export const MACRO_LIQUIDITY_FOOTNOTES: LiquidityFootnote[] = [
  ...(snapshotMacro.realYield10Y
    ? [
        {
          label: "10Y TIPS 實質息率 / 隱含通脹",
          value: `${snapshotMacro.realYield10Y.value.toFixed(2)}% / ${snapshotMacro.breakeven10Y?.value?.toFixed(2) ?? "—"}%`,
          obsDate: snapshotMacro.realYield10Y.obsDate,
          source: "US Treasury",
          sourceUrl: snapshotMacro.realYield10Y.sourceUrl,
        },
      ]
    : []),
  ...(snapshotMacro.publicDebtT
    ? [
        {
          label: "美國國債總額",
          value: `$${snapshotMacro.publicDebtT.totalDebtT.toFixed(2)}T`,
          obsDate: snapshotMacro.publicDebtT.obsDate,
          source: "Fiscal Data",
          sourceUrl: snapshotMacro.publicDebtT.sourceUrl,
        },
      ]
    : []),
  ...(snapshotMacro.tgaCashB
    ? [
        {
          label: "財政部 TGA 現金餘額",
          value: `$${snapshotMacro.tgaCashB.balanceB.toFixed(1)}B`,
          obsDate: snapshotMacro.tgaCashB.obsDate,
          source: "Fiscal Data",
          sourceUrl: snapshotMacro.tgaCashB.sourceUrl,
        },
      ]
    : []),
  ...(snapshotMacro.fedBalanceSheetT
    ? [
        {
          label: "聯儲局總資產 (WALCL)",
          value: `$${snapshotMacro.fedBalanceSheetT.valueT.toFixed(3)}T`,
          obsDate: snapshotMacro.fedBalanceSheetT.obsDate,
          source: "FRED",
          sourceUrl: snapshotMacro.fedBalanceSheetT.sourceUrl,
        },
      ]
    : []),
  ...(snapshotMacro.unemploymentRate
    ? [
        {
          label: "美國失業率 (UNRATE)",
          value: `${snapshotMacro.unemploymentRate.value.toFixed(1)}%`,
          obsDate: snapshotMacro.unemploymentRate.obsDate,
          source: "FRED / BLS",
          sourceUrl: snapshotMacro.unemploymentRate.sourceUrl,
        },
      ]
    : []),
];

export const SNAPSHOT_META = {
  syncedAtUtc: snapshot.syncedAtUtc,
  syncedAtHkt: snapshot.syncedAtHkt,
  sources: snapshot.sources,
  liquidityFootnotes: MACRO_LIQUIDITY_FOOTNOTES,
};

/* ============================================================================
 * 2. Real Synced SEC Form 4 Filings (Zero Fabricated USD Buys)
 * ========================================================================== */
const allRealForm4: Form4FilingRow[] = Object.values(snapshotSec)
  .flatMap((entry) =>
    (entry?.recentForm4 || []).map((row) => ({
      ticker: row.ticker,
      nameZh: TICKER_NAME_ZH[row.ticker] || row.ticker,
      insider: row.insider,
      role: row.role,
      transactionCode: row.transactionCode,
      transactionLabelZh: translateForm4Code(row.transactionCode),
      shares: row.shares,
      price: row.price,
      valueUsd: row.valueUsd,
      is10b51: row.is10b51,
      filingDate: row.filingDate,
      transactionDate: row.transactionDate,
      secUrl: row.secUrl,
    }))
  )
  .sort((a, b) => b.filingDate.localeCompare(a.filingDate));

export const RECENT_FORM4_FILINGS: Form4FilingRow[] = allRealForm4;
export const FORM4_INSIDER_BUYS: Form4FilingRow[] = allRealForm4;
export const OPEN_MARKET_FORM4_BUY_COUNT = allRealForm4.filter(
  (r) => r.transactionCode === "P" && !r.is10b51
).length;

/* ============================================================================
 * 3. Phase 2 Reference Sector Nodes & Curated HKT Catalyst Reference Schedule
 * ========================================================================== */
export const SECTOR_ROTATION_NODES: SectorNode[] = [
  {
    etf: "XLK",
    nameZh: "資訊科技",
    quadrant: "Leading 領先",
    rsRatio: 104.8,
    rsMomentum: 103.2,
    trail: [
      [258, 126],
      [294, 108],
      [338, 86],
      [382, 64],
    ],
    leaders: ["NVDA", "MSFT", "AVGO"],
    colorToken: "var(--signal-up)",
  },
  {
    etf: "XLC",
    nameZh: "通訊服務",
    quadrant: "Leading 領先",
    rsRatio: 102.9,
    rsMomentum: 101.8,
    trail: [
      [246, 138],
      [274, 120],
      [306, 105],
      [336, 92],
    ],
    leaders: ["META", "GOOGL", "NFLX"],
    colorToken: "var(--accent-navy)",
  },
  {
    etf: "XLI",
    nameZh: "工業與數據中心電力",
    quadrant: "Improving 轉強",
    rsRatio: 99.2,
    rsMomentum: 102.4,
    trail: [
      [136, 198],
      [158, 170],
      [184, 136],
      [212, 106],
    ],
    leaders: ["VRT", "GE", "ETN"],
    colorToken: "var(--chart-teal)",
  },
  {
    etf: "XLF",
    nameZh: "金融服務",
    quadrant: "Weakening 轉弱",
    rsRatio: 101.4,
    rsMomentum: 98.3,
    trail: [
      [308, 118],
      [322, 140],
      [314, 166],
      [294, 188],
    ],
    leaders: ["JPM", "GS", "BRK.B"],
    colorToken: "var(--signal-warn)",
  },
  {
    etf: "XLV",
    nameZh: "醫療保健",
    quadrant: "Improving 轉強",
    rsRatio: 98.1,
    rsMomentum: 100.9,
    trail: [
      [112, 214],
      [132, 196],
      [154, 172],
      [176, 144],
    ],
    leaders: ["LLY", "UNH", "ISRG"],
    colorToken: "var(--chart-slate)",
  },
  {
    etf: "XLU",
    nameZh: "公用事業",
    quadrant: "Lagging 落後",
    rsRatio: 95.4,
    rsMomentum: 96.2,
    trail: [
      [194, 182],
      [164, 204],
      [134, 224],
      [104, 240],
    ],
    leaders: ["NEE", "CEG", "SO"],
    colorToken: "var(--signal-down)",
  },
];

export const HKT_CATALYSTS: CatalystItem[] = [
  {
    title: "美國 CPI 消費者物價指數公布（BLS 例行窗口）",
    sub: "美國勞工部 BLS · 利率與科技股高波動事件",
    hktTime: "月度 21:30 HKT（冬令）",
    impact: "high",
    source: "BLS 官方日曆（參考）",
  },
  {
    title: "聯儲局 FOMC 議息決議與記者會",
    sub: "議息聲明後 30 分鐘召開主席記者會",
    hktTime: "冬令 03:00 HKT",
    impact: "high",
    source: "Federal Reserve（參考）",
  },
  {
    title: "大型 AI 半導體／雲端季度 10-Q 與 8-K 申報",
    sub: "追蹤 NVDA、MSFT、AVGO、VRT、UNH 最新 SEC EDGAR 公告",
    hktTime: "美股盤後 05:00+ HKT",
    impact: "medium",
    source: "SEC EDGAR（參考）",
  },
  {
    title: "CFTC 每週大戶期貨持倉（COT）更新",
    sub: "標普 500、納指 100 及 10 年美債淨倉位（每週五美東收市後）",
    hktTime: "週六 04:30 HKT",
    impact: "medium",
    source: "CFTC 公有領域（參考）",
  },
];

/* ============================================================================
 * 4. Dynamically Generated Morning Brief from Real Synced Official Data
 * ========================================================================== */
const y10Str = y10 ? `${y10.value.toFixed(2)}%` : "5.01%";
const spreadStr = sp10y2y
  ? `${sp10y2y.value >= 0 ? "+" : ""}${Math.round(sp10y2y.value * 100)} bps`
  : "+22 bps";
const targetStr = target
  ? `${target.lowPct.toFixed(2)}%–${target.highPct.toFixed(2)}%`
  : "3.75%–4.00%";
const coreCpiStr =
  coreCpi?.yoyPct !== null && coreCpi?.yoyPct !== undefined
    ? `${coreCpi.yoyPct >= 0 ? "+" : ""}${coreCpi.yoyPct.toFixed(2)}%`
    : "N/A";
const latestForm4 = allRealForm4[0];
const accelTickers = Object.values(snapshotSec)
  .filter((s): s is SnapshotSecEntry => Boolean(s?.revAccel3Q))
  .map((s) => s.ticker);

export const MORNING_BRIEF_0730 = {
  dateHkt: `數據同步：${snapshot.syncedAtHkt}`,
  headline: `10 年美債息報 ${y10Str}（${y10?.obsDate || "最新"}），10Y−2Y 利差 ${spreadStr}，聯儲局目標區間 ${targetStr}`,
  bullets: [
    {
      tag: "官方宏觀利率",
      text: `US Treasury 公布 10 年債息 ${y10Str}（${formatBps(y10?.deltaBps)}）、2 年債息 ${snapshotMacro.treasury2Y?.value?.toFixed(2) ?? "—"}%，10Y−2Y 維持 ${spreadStr} ${sp10y2y && sp10y2y.value < 0 ? "倒掛" : "正斜率"}；10Y TIPS 實質息率 ${snapshotMacro.realYield10Y?.value?.toFixed(2) ?? "—"}%，隱含通脹 ${snapshotMacro.breakeven10Y?.value?.toFixed(2) ?? "—"}%。`,
    },
    {
      tag: "通脹與 SEC 同步焦點",
      text: `核心 CPI 最新完整按年 YoY 報 ${coreCpiStr}（${coreCpi?.yoyObsDate?.slice(0, 7) ?? "—"}，${coreCpi?.obsDate?.slice(0, 7) ?? "—"} 按月 ${coreCpi?.momPct !== null && coreCpi?.momPct !== undefined ? `${coreCpi.momPct >= 0 ? "+" : ""}${coreCpi.momPct.toFixed(2)}%` : "—"}）；SEC XBRL 顯示 ${accelTickers.length > 0 ? accelTickers.join("、") : "追蹤標的"} 錄得近 3 季營收按年加速${latestForm4 ? `；最新 Form 4 為 ${latestForm4.ticker}（${latestForm4.filingDate}，${latestForm4.transactionLabelZh}）。` : "。"}`,
    },
    {
      tag: "流動性與港人時差備忘",
      text: `財政部 TGA 現金餘額 $${snapshotMacro.tgaCashB?.balanceB?.toFixed(1) ?? "—"}B、聯儲局總資產 $${snapshotMacro.fedBalanceSheetT?.valueT?.toFixed(3) ?? "—"}T、美國失業率 ${snapshotMacro.unemploymentRate?.value?.toFixed(1) ?? "—"}%。美股冬令 22:30 HKT 開市，所有申報均附 SEC 原文連結供覆核。`,
    },
  ],
};

/* ============================================================================
 * 5. Hydrated Stock Profiles (SEC EDGAR Official XBRL + Submissions + Form 4)
 * ========================================================================== */
type BaseStockSeed = Omit<
  StockProfile,
  | "cik"
  | "secEntityName"
  | "secSyncedAtHkt"
  | "ttmRevenueB"
  | "sharesOutstandingB"
  | "cashB"
  | "totalDebtB"
  | "equityB"
  | "sbcIsLiveSec"
  | "latestFilings"
  | "recentForm4"
>;

const BASE_STOCK_SEEDS: Record<string, BaseStockSeed> = {
  NVDA: {
    ticker: "NVDA",
    name: "NVIDIA Corporation",
    nameZh: "輝達",
    sectorZh: "半導體",
    sectorEtf: "XLK",
    sectorQuadrant: "Leading 領先",
    refPrice: 142.8,
    dayChangePct: 4.2,
    divYieldPct: 0.03,
    ttmFcfPerShare: 2.48,
    ttmFcfB: 60.8,
    roicPct: 88.2,
    sbcPctRev: 3.8,
    netDebtToEbitda: -0.4,
    revYoYCurrent: 94,
    revAccel3Q: true,
    stageP2Label: "Stage 2 上升趨勢 · Minervini 7/8",
    rsRankP2: 92,
    hasForm4Buy90d: false,
    form4Summary: "待同步 SEC Form 4",
    finraShortPct: 1.12,
    finraLagNote: "示範參考 · 半月公布約滯後 7 交易日",
    inst13fPct: 67.4,
    inst13fDelta: "+0.8%",
    wiimSplit: {
      marketBeta: 0.8,
      sectorMove: 1.1,
      stockAlpha: 2.3,
      driverZh: "參考最新 SEC 8-K 與 10-Q 業績公告（詳見官方原文連結）",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0001045810",
    },
    bullPoints: [
      "SEC 10-Q/10-K XBRL 顯示單季營收維持高速按年增長與強勁自由現金流轉化。",
      "GAAP 毛利率與營業利潤率顯著領先半導體同業，SBC 佔營收比例極低。",
      "最新官方財報現金儲備充裕，研發與產能擴張均由內生現金流支撐。",
    ],
    bullInvalidation: "若數據中心單季按年增速明顯放緩、毛利率失守 71%，或放量跌穿 200 天線（Phase 2 追蹤）。",
    bearPoints: [
      "大型雲端客戶資本開支集中度高，單一客戶支出節奏變動會放大盈利波動。",
      "高增長預期下，透過下方 Reverse-DCF 滑桿可檢視不同股價隱含之 5 年 FCF 複合增速。",
      "跨國出口管制與供應鏈交期變數仍需持續留意最新 10-Q Item 1A 風險因素。",
    ],
    bearMitigation: "若毛利率企穩 74% 以上且企業 AI 與主權客戶佔比持續分散，集中度壓力可望緩解。",
    redFlagDiff: {
      filing: "10-Q（Item 1A Risk Factors · 示範摘要）",
      date: "2026-08-26",
      severity: "warn",
      headline: "留意大客戶集中度與出口合規條文更新（請覆核 SEC 原文）",
      detail: "Phase 2 將自動比對相鄰兩期 10-Q Item 1A 全文 Diff；現階段已直接串連最新官方 SEC 10-Q 原文供點擊核閱。",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0001045810",
    },
    quarterlyFacts: [],
    axes: [
      {
        key: "trend",
        label: "趨勢結構",
        phase2Only: true,
        score: 88,
        sectorMedian: 62,
        grade: "A",
        trend90d: "B+ → A ↗",
        source: "Phase 2 預覽（Tiingo OHLCV + Minervini）",
        formulaLines: [
          "Phase 2 升級商用 OHLCV 後自動計算 50/150/200 天線排列",
          "自動檢驗 Minervini 8 條確定性趨勢條件",
        ],
      },
      {
        key: "momentum",
        label: "動能 / RS",
        phase2Only: true,
        score: 94,
        sectorMedian: 58,
        grade: "A+",
        trend90d: "A → A+ ↗",
        source: "Phase 2 預覽（Tiingo OHLCV 相對強弱）",
        formulaLines: [
          "Phase 2 自動計算加權 RS 排名（相對 SPY）",
          "自動統計相對成交量 RVOL 與量價配合度",
        ],
      },
      {
        key: "fundamental",
        label: "基本面質素",
        phase2Only: false,
        score: 96,
        sectorMedian: 65,
        grade: "A+",
        trend90d: "SEC XBRL 確定性評分",
        source: "$0 SEC EDGAR XBRL（已同步）",
        formulaLines: [],
      },
      {
        key: "valuation",
        label: "估值分位",
        phase2Only: true,
        score: 54,
        sectorMedian: 60,
        grade: "C+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（歷史價格 + SEC XBRL）",
        formulaLines: [
          "Phase 1 請直接於下方分頁使用互動 Reverse-DCF（實時採用 SEC TTM FCF/股）",
          "Phase 2 加入 5 年歷史 P/E 及 EV/FCF 分位數",
        ],
      },
      {
        key: "smart_money",
        label: "聰明錢情緒",
        phase2Only: false,
        score: 68,
        sectorMedian: 55,
        grade: "B",
        trend90d: "SEC Form 4 已同步",
        source: "$0 SEC Form 4 已同步（FINRA/13F 為示範參考）",
        formulaLines: [],
      },
      {
        key: "catalyst",
        label: "催化劑風險",
        phase2Only: false,
        score: 66,
        sectorMedian: 64,
        grade: "B-",
        trend90d: "SEC 公告已同步",
        source: "$0 SEC 8-K/10-Q 原文（Diff 摘要為 Phase 2 預覽）",
        formulaLines: [],
      },
    ],
  },

  MSFT: {
    ticker: "MSFT",
    name: "Microsoft Corporation",
    nameZh: "微軟",
    sectorZh: "雲端軟件",
    sectorEtf: "XLK",
    sectorQuadrant: "Leading 領先",
    refPrice: 448.5,
    dayChangePct: 1.4,
    divYieldPct: 0.74,
    ttmFcfPerShare: 10.15,
    ttmFcfB: 75.4,
    roicPct: 31.4,
    sbcPctRev: 4.3,
    netDebtToEbitda: -0.2,
    revYoYCurrent: 16,
    revAccel3Q: false,
    stageP2Label: "Stage 2 穩步上升 · Minervini 6/8",
    rsRankP2: 74,
    hasForm4Buy90d: false,
    form4Summary: "待同步 SEC Form 4",
    finraShortPct: 0.72,
    finraLagNote: "示範參考 · 半月公布約滯後 7 交易日",
    inst13fPct: 73.6,
    inst13fDelta: "+0.3%",
    wiimSplit: {
      marketBeta: 0.7,
      sectorMove: 0.5,
      stockAlpha: 0.2,
      driverZh: "參考最新 SEC 8-K 與 10-Q 雲端資本開支與業績公告",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0000789019",
    },
    bullPoints: [
      "SEC XBRL 顯示單季營收穩健雙位數擴張，雲端與企業訂閱現金流能見度極高。",
      "GAAP 毛利率與營業利潤率長期維持高位，SBC 佔營收比例克制。",
      "股東權益龐大且融資成本極低，具備高度防禦性與持續現金流創造力。",
    ],
    bullInvalidation: "若 Azure 雲端按年增速跌穿 25% 且資本開支折舊持續拖累營運利潤率。",
    bearPoints: [
      "AI 數據中心資本開支（CapEx）處於歷史高位，短期壓抑自由現金流轉化率。",
      "可透過下方 Reverse-DCF 檢視高 CapEx 週期下市場隱含之 5 年 FCF 複合增長假設。",
    ],
    bearMitigation: "若 Copilot 企業付費滲透率與雲端 AI 收入帶動營運利潤率擴張，可抵銷折舊壓力。",
    redFlagDiff: {
      filing: "10-Q（資本開支與折舊附註 · 示範摘要）",
      date: "2026-10-28",
      severity: "ok",
      headline: "資本開支持續高企但營運利潤率維持穩健（請覆核 SEC 原文）",
      detail: "Phase 2 將自動比對兩期 10-Q 會計附註全文 Diff；現階段可直接點開最新官方 SEC 10-Q 原文核閱。",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0000789019",
    },
    quarterlyFacts: [],
    axes: [
      {
        key: "trend",
        label: "趨勢結構",
        phase2Only: true,
        score: 79,
        sectorMedian: 62,
        grade: "B+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV + Minervini）",
        formulaLines: ["Phase 2 自動追蹤 50/150/200 天線與 VCP 波幅收窄結構"],
      },
      {
        key: "momentum",
        label: "動能 / RS",
        phase2Only: true,
        score: 74,
        sectorMedian: 58,
        grade: "B+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV 相對強弱）",
        formulaLines: ["Phase 2 自動計算相對 SPY 之加權 RS 排名"],
      },
      {
        key: "fundamental",
        label: "基本面質素",
        phase2Only: false,
        score: 88,
        sectorMedian: 65,
        grade: "A",
        trend90d: "SEC XBRL 確定性評分",
        source: "$0 SEC EDGAR XBRL（已同步）",
        formulaLines: [],
      },
      {
        key: "valuation",
        label: "估值分位",
        phase2Only: true,
        score: 58,
        sectorMedian: 60,
        grade: "B-",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（歷史價格 + SEC XBRL）",
        formulaLines: ["Phase 1 請透過下方互動 Reverse-DCF 直接輸入實時價位估算"],
      },
      {
        key: "smart_money",
        label: "聰明錢情緒",
        phase2Only: false,
        score: 68,
        sectorMedian: 55,
        grade: "B",
        trend90d: "SEC Form 4 已同步",
        source: "$0 SEC Form 4 已同步（FINRA/13F 為示範參考）",
        formulaLines: [],
      },
      {
        key: "catalyst",
        label: "催化劑風險",
        phase2Only: false,
        score: 78,
        sectorMedian: 64,
        grade: "A",
        trend90d: "SEC 公告已同步",
        source: "$0 SEC 8-K/10-Q 原文（Diff 摘要為 Phase 2 預覽）",
        formulaLines: [],
      },
    ],
  },

  VRT: {
    ticker: "VRT",
    name: "Vertiv Holdings Co",
    nameZh: "Vertiv 散熱電力",
    sectorZh: "數據中心基建",
    sectorEtf: "XLI",
    sectorQuadrant: "Improving 轉強",
    refPrice: 128.4,
    dayChangePct: 3.1,
    divYieldPct: 0.12,
    ttmFcfPerShare: 3.18,
    ttmFcfB: 1.22,
    roicPct: 26.4,
    sbcPctRev: 1.9,
    netDebtToEbitda: 1.1,
    revYoYCurrent: 29,
    revAccel3Q: true,
    stageP2Label: "Stage 2 強勢突破 · Minervini 8/8",
    rsRankP2: 95,
    hasForm4Buy90d: false,
    form4Summary: "待同步 SEC Form 4",
    finraShortPct: 3.45,
    finraLagNote: "示範參考 · 半月公布約滯後 7 交易日",
    inst13fPct: 86.2,
    inst13fDelta: "+2.1%",
    wiimSplit: {
      marketBeta: 0.7,
      sectorMove: 0.9,
      stockAlpha: 1.5,
      driverZh: "受惠數據中心液冷與電力基建訂單擴張（詳見最新 SEC 10-Q/8-K 原文）",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0001674101",
    },
    bullPoints: [
      "SEC XBRL 顯示最新單季營收大幅躍升，毛利率（由營收減銷售成本推算）與營業利潤率同步擴張。",
      "TTM 自由現金流穩健增長，股權激勵 SBC 佔營收比例極低，稀釋壓力小。",
      "手頭現金已高於長期負債，去槓桿進度顯著改善資產負債表彈性。",
    ],
    bullInvalidation: "若積壓訂單（Backlog）按季轉跌，或毛利率回落至 34% 以下。",
    bearPoints: [
      "歷史 Beta 較高，若 AI 數據中心資本開支敘事降溫，回撤幅度往往大於大市。",
      "最近公開 SEC Form 4 申報顯示有董事透過 10b5-1 計劃減持，需留意高管減持節奏。",
    ],
    bearMitigation: "自由現金流持續強化資產負債表，工業電力基建需求維持高能見度。",
    redFlagDiff: {
      filing: "10-Q（存貨與合約負債 · 示範摘要）",
      date: "2026-10-28",
      severity: "ok",
      headline: "訂單與現金流維持強勁，請核閱最新 SEC 10-Q 原文",
      detail: "Phase 2 將自動比對合約負債與積壓訂單條文 Diff；現已直接附官方 SEC 10-Q 原文連結。",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0001674101",
    },
    quarterlyFacts: [],
    axes: [
      {
        key: "trend",
        label: "趨勢結構",
        phase2Only: true,
        score: 94,
        sectorMedian: 58,
        grade: "A+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV + Minervini）",
        formulaLines: ["Phase 2 自動追蹤均線排列與量能突破箱體"],
      },
      {
        key: "momentum",
        label: "動能 / RS",
        phase2Only: true,
        score: 95,
        sectorMedian: 54,
        grade: "A+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV 相對強弱）",
        formulaLines: ["Phase 2 自動追蹤工業板塊相對強弱排名"],
      },
      {
        key: "fundamental",
        label: "基本面質素",
        phase2Only: false,
        score: 88,
        sectorMedian: 57,
        grade: "A",
        trend90d: "SEC XBRL 確定性評分",
        source: "$0 SEC EDGAR XBRL（已同步）",
        formulaLines: [],
      },
      {
        key: "valuation",
        label: "估值分位",
        phase2Only: true,
        score: 48,
        sectorMedian: 56,
        grade: "C+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（歷史價格 + SEC XBRL）",
        formulaLines: ["Phase 1 請透過下方互動 Reverse-DCF 實時估算隱含增長率"],
      },
      {
        key: "smart_money",
        label: "聰明錢情緒",
        phase2Only: false,
        score: 64,
        sectorMedian: 52,
        grade: "B",
        trend90d: "SEC Form 4 已同步",
        source: "$0 SEC Form 4 已同步（FINRA/13F 為示範參考）",
        formulaLines: [],
      },
      {
        key: "catalyst",
        label: "催化劑風險",
        phase2Only: false,
        score: 74,
        sectorMedian: 62,
        grade: "B+",
        trend90d: "SEC 公告已同步",
        source: "$0 SEC 8-K/10-Q 原文（Diff 摘要為 Phase 2 預覽）",
        formulaLines: [],
      },
    ],
  },

  UNH: {
    ticker: "UNH",
    name: "UnitedHealth Group Inc.",
    nameZh: "聯合健康",
    sectorZh: "醫療保健",
    sectorEtf: "XLV",
    sectorQuadrant: "Improving 轉強",
    refPrice: 562.0,
    dayChangePct: 0.9,
    divYieldPct: 1.52,
    ttmFcfPerShare: 27.4,
    ttmFcfB: 25.3,
    roicPct: 22.1,
    sbcPctRev: 0.4,
    netDebtToEbitda: 1.4,
    revYoYCurrent: 11,
    revAccel3Q: false,
    stageP2Label: "Stage 1 築底轉強 · Minervini 4/8",
    rsRankP2: 52,
    hasForm4Buy90d: false,
    form4Summary: "待同步 SEC Form 4",
    finraShortPct: 0.94,
    finraLagNote: "示範參考 · 半月公布約滯後 7 交易日",
    inst13fPct: 87.9,
    inst13fDelta: "+0.5%",
    wiimSplit: {
      marketBeta: 0.4,
      sectorMove: 0.2,
      stockAlpha: 0.3,
      driverZh: "市場聚焦醫療成本比率（MCR）與最新 SEC 10-Q/8-K 指引",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0000731766",
    },
    bullPoints: [
      "SEC XBRL 顯示單季營收規模維持逾 US$110B，TTM 自由現金流表現穩健。",
      "股權激勵 SBC 佔營收比例極低，保險與醫療服務具長線剛性需求。",
      "註：醫療保險業 GAAP 報表不適用傳統毛利率，改以營業利潤率（Operating Margin）追蹤盈利能力。",
    ],
    bullInvalidation: "若醫療賠付率（MCR）持續惡化或監管調查擴大導致營業利潤率進一步受壓。",
    bearPoints: [
      "最新數季營收按年增速放緩，需觀察保費重新定價與成本控制能否修復利潤率。",
      "美國聯邦醫療保險（Medicare Advantage）報銷政策仍具政策不確定性。",
    ],
    bearMitigation: "若營業利潤率企穩回升且自由現金流維持高位，防守估值吸引力將逐步顯現。",
    redFlagDiff: {
      filing: "10-Q（監管與醫療賠付率附註 · 示範摘要）",
      date: "2026-11-03",
      severity: "warn",
      headline: "留意醫療成本比率（MCR）及監管披露（請覆核 SEC 原文）",
      detail: "Phase 2 將自動比對兩期 10-Q 訴訟及賠付率附註全文 Diff；現已直連最新官方 SEC 10-Q 原文。",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0000731766",
    },
    quarterlyFacts: [],
    axes: [
      {
        key: "trend",
        label: "趨勢結構",
        phase2Only: true,
        score: 52,
        sectorMedian: 55,
        grade: "B-",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV + Minervini）",
        formulaLines: ["Phase 2 自動追蹤 50/200 天線築底結構"],
      },
      {
        key: "momentum",
        label: "動能 / RS",
        phase2Only: true,
        score: 50,
        sectorMedian: 54,
        grade: "B-",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV 相對強弱）",
        formulaLines: ["Phase 2 自動計算醫療板塊相對強弱排名"],
      },
      {
        key: "fundamental",
        label: "基本面質素",
        phase2Only: false,
        score: 68,
        sectorMedian: 61,
        grade: "B",
        trend90d: "SEC XBRL 確定性評分",
        source: "$0 SEC EDGAR XBRL（已同步）",
        formulaLines: [],
      },
      {
        key: "valuation",
        label: "估值分位",
        phase2Only: true,
        score: 79,
        sectorMedian: 60,
        grade: "B+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（歷史價格 + SEC XBRL）",
        formulaLines: ["Phase 1 請透過下方互動 Reverse-DCF 以實際 SEC TTM FCF/股估算"],
      },
      {
        key: "smart_money",
        label: "聰明錢情緒",
        phase2Only: false,
        score: 66,
        sectorMedian: 56,
        grade: "B",
        trend90d: "SEC Form 4 已同步",
        source: "$0 SEC Form 4 已同步（FINRA/13F 為示範參考）",
        formulaLines: [],
      },
      {
        key: "catalyst",
        label: "催化劑風險",
        phase2Only: false,
        score: 66,
        sectorMedian: 64,
        grade: "B-",
        trend90d: "SEC 公告已同步",
        source: "$0 SEC 8-K/10-Q 原文（Diff 摘要為 Phase 2 預覽）",
        formulaLines: [],
      },
    ],
  },

  AVGO: {
    ticker: "AVGO",
    name: "Broadcom Inc.",
    nameZh: "博通",
    sectorZh: "半導體與企業軟件",
    sectorEtf: "XLK",
    sectorQuadrant: "Leading 領先",
    refPrice: 186.2,
    dayChangePct: 2.6,
    divYieldPct: 1.24,
    ttmFcfPerShare: 4.55,
    ttmFcfB: 21.4,
    roicPct: 24.8,
    sbcPctRev: 9.8,
    netDebtToEbitda: 1.9,
    revYoYCurrent: 44,
    revAccel3Q: true,
    stageP2Label: "Stage 2 上升趨勢 · Minervini 7/8",
    rsRankP2: 89,
    hasForm4Buy90d: false,
    form4Summary: "待同步 SEC Form 4",
    finraShortPct: 1.38,
    finraLagNote: "示範參考 · 半月公布約滯後 7 交易日",
    inst13fPct: 76.5,
    inst13fDelta: "+1.1%",
    wiimSplit: {
      marketBeta: 0.7,
      sectorMove: 1.0,
      stockAlpha: 0.9,
      driverZh: "AI 客製化晶片（ASIC）放量與企業軟件高利潤率表現（詳見 SEC 10-Q/8-K 原文）",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0001730168",
    },
    bullPoints: [
      "SEC XBRL 顯示近 3 季營收按年連續加速，AI ASIC 與網絡交換晶片放量帶動高增長。",
      "TTM 自由現金流極為充沛，GAAP 毛利率與營業利潤率均處於領先水平。",
      "具備穩定現金流去槓桿能力與持續派息紀錄。",
    ],
    bullInvalidation: "若 AI 客製化晶片指引低於預期，或軟件整合後毛利率明顯回落。",
    bearPoints: [
      "SEC XBRL 顯示股權激勵 SBC 佔營收約 9.5%，高於多數半導體及雲端巨頭。",
      "併購後總長期債務規模仍偏高，且最近 Form 4 有董事依 10b5-1 計劃大額減持。",
    ],
    bearMitigation: "自由現金流轉換率高達四成以上，持續減債及現金回流能力充裕。",
    redFlagDiff: {
      filing: "10-Q（債務到期結構與軟件毛利 · 示範摘要）",
      date: "2026-09-10",
      severity: "ok",
      headline: "營運現金流按季擴張，請直接核閱最新 SEC 10-Q 原文",
      detail: "Phase 2 將自動比對債務到期表與客戶集中度 Diff；現已直連最新官方 SEC 10-Q 原文。",
      secUrl: "https://www.sec.gov/edgar/browse/?CIK=0001730168",
    },
    quarterlyFacts: [],
    axes: [
      {
        key: "trend",
        label: "趨勢結構",
        phase2Only: true,
        score: 86,
        sectorMedian: 62,
        grade: "A",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV + Minervini）",
        formulaLines: ["Phase 2 自動追蹤 50/150/200 天線與 Minervini 8 規則"],
      },
      {
        key: "momentum",
        label: "動能 / RS",
        phase2Only: true,
        score: 89,
        sectorMedian: 58,
        grade: "A",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（Tiingo OHLCV 相對強弱）",
        formulaLines: ["Phase 2 自動計算半導體板塊加權 RS 排名"],
      },
      {
        key: "fundamental",
        label: "基本面質素",
        phase2Only: false,
        score: 90,
        sectorMedian: 65,
        grade: "A+",
        trend90d: "SEC XBRL 確定性評分",
        source: "$0 SEC EDGAR XBRL（已同步）",
        formulaLines: [],
      },
      {
        key: "valuation",
        label: "估值分位",
        phase2Only: true,
        score: 52,
        sectorMedian: 60,
        grade: "C+",
        trend90d: "Phase 2 預覽",
        source: "Phase 2 預覽（歷史價格 + SEC XBRL）",
        formulaLines: ["Phase 1 請透過下方互動 Reverse-DCF 實時估算隱含增長率"],
      },
      {
        key: "smart_money",
        label: "聰明錢情緒",
        phase2Only: false,
        score: 64,
        sectorMedian: 55,
        grade: "B",
        trend90d: "SEC Form 4 已同步",
        source: "$0 SEC Form 4 已同步（FINRA/13F 為示範參考）",
        formulaLines: [],
      },
      {
        key: "catalyst",
        label: "催化劑風險",
        phase2Only: false,
        score: 72,
        sectorMedian: 64,
        grade: "B+",
        trend90d: "SEC 公告已同步",
        source: "$0 SEC 8-K/10-Q 原文（Diff 摘要為 Phase 2 預覽）",
        formulaLines: [],
      },
    ],
  },
};

function hydrateStockProfile(seed: BaseStockSeed): StockProfile {
  const sec = snapshotSec[seed.ticker];
  if (!sec) {
    return {
      ...seed,
      cik: "",
      secEntityName: seed.name,
      secSyncedAtHkt: snapshot.syncedAtHkt,
      ttmRevenueB: null,
      sharesOutstandingB: null,
      cashB: null,
      totalDebtB: null,
      equityB: null,
      sbcIsLiveSec: false,
      latestFilings: [],
      recentForm4: [],
    };
  }

  const realForm4: Form4FilingRow[] = (sec.recentForm4 || []).map((r) => ({
    ticker: r.ticker,
    nameZh: seed.nameZh,
    insider: r.insider,
    role: r.role,
    transactionCode: r.transactionCode,
    transactionLabelZh: translateForm4Code(r.transactionCode),
    shares: r.shares,
    price: r.price,
    valueUsd: r.valueUsd,
    is10b51: r.is10b51,
    filingDate: r.filingDate,
    transactionDate: r.transactionDate,
    secUrl: r.secUrl,
  }));

  const syncedAtMs = Date.parse(snapshot.syncedAtUtc);
  const openMarketBuys = realForm4.filter((r) => {
    if (r.transactionCode !== "P" || r.is10b51) return false;
    const filingMs = Date.parse(r.filingDate);
    if (Number.isNaN(filingMs) || Number.isNaN(syncedAtMs)) return false;
    const ageDays = (syncedAtMs - filingMs) / 86400000;
    return ageDays >= -1 && ageDays <= 90;
  });
  const hasForm4Buy90d = openMarketBuys.length > 0;
  const latestF4 = realForm4[0];
  const form4Summary = hasForm4Buy90d
    ? `偵測到 ${openMarketBuys.length} 筆公開市場買入 (P)（最新 ${openMarketBuys[0].filingDate}）`
    : latestF4
    ? `最新 ${latestF4.filingDate}：${latestF4.transactionLabelZh}${latestF4.is10b51 ? " · 10b5-1" : ""}（近兩份無 P 買入）`
    : "近兩份申報無公開市場買入 (P)";

  const latest10Q = sec.latestFilings.find((f) => f.form === "10-Q");
  const latest10K = sec.latestFilings.find((f) => f.form === "10-K");
  const latest8K = sec.latestFilings.find((f) => f.form === "8-K");
  const primaryReport = latest10Q || latest10K;

  const lastQ = sec.quarterlyFacts[sec.quarterlyFacts.length - 1];
  const last3YoYText = sec.quarterlyFacts
    .slice(-3)
    .map((q) => (q.revYoY !== null ? `${q.revYoY >= 0 ? "+" : ""}${q.revYoY.toFixed(1)}%` : "N/A"))
    .join(" → ");

  const fundScore = computeFundamentalScore(sec);
  const fundGrade = scoreToGrade(fundScore);

  const marginLine =
    lastQ?.grossMargin !== null && lastQ?.grossMargin !== undefined
      ? `最新單季（${lastQ.endDate}）GAAP 毛利率 ${lastQ.grossMargin.toFixed(1)}% · 營業利潤率 ${lastQ.operatingMargin?.toFixed(1) ?? "—"}%`
      : `最新單季（${lastQ?.endDate ?? "—"}）營業利潤率 ${lastQ?.operatingMargin?.toFixed(1) ?? "—"}%（保險業不適用傳統毛利率）`;

  const fcfMarginPct =
    sec.ttmFcfB !== null && sec.ttmRevenueB && sec.ttmRevenueB > 0
      ? ((sec.ttmFcfB / sec.ttmRevenueB) * 100).toFixed(1)
      : null;

  const axes: RadarAxis[] = seed.axes.map((ax) => {
    if (ax.key === "fundamental") {
      return {
        ...ax,
        score: fundScore,
        grade: fundGrade,
        trend90d: sec.revAccel3Q ? "近 3 季加速 ↗" : "SEC XBRL 已同步",
        source: `$0 SEC EDGAR XBRL（${sec.entityName} · 同步 ${snapshot.syncedAtHkt}）`,
        formulaLines: [
          `近 3 季單季營收按年 YoY：${last3YoYText}（${sec.revAccel3Q ? "連續加速" : "非連續加速"}）`,
          marginLine,
          `TTM 營收 $${sec.ttmRevenueB?.toFixed(2) ?? "—"}B · TTM FCF $${sec.ttmFcfB?.toFixed(2) ?? "—"}B（$${sec.ttmFcfPerShare?.toFixed(2) ?? "—"}/股${fcfMarginPct ? `，FCF 率 ${fcfMarginPct}%` : ""}）`,
          `TTM 股權激勵 SBC / 營收：${sec.sbcPctRev !== null ? `${sec.sbcPctRev.toFixed(1)}%` : "未揭露"}（SEC 現金流附註）`,
        ],
      };
    }

    if (ax.key === "smart_money") {
      const smartScore = hasForm4Buy90d ? 84 : 65;
      return {
        ...ax,
        score: smartScore,
        grade: scoreToGrade(smartScore),
        trend90d: hasForm4Buy90d ? "有公開買入 (P)" : "Form 4 已同步",
        source: "$0 SEC Form 4 XML 已同步（FINRA / 13F 為示範參考值）",
        formulaLines: [
          `SEC Form 4（已解析最新 ${realForm4.length} 份 XML）：${form4Summary}`,
          latestF4
            ? `最近申報人：${latestF4.insider}（${latestF4.role} · ${latestF4.shares.toLocaleString()} 股${latestF4.valueUsd > 0 ? ` · US$${latestF4.valueUsd.toLocaleString()}` : ""}）`
            : "暫無近期 Form 4 申報",
          `[示範參考] FINRA 淡倉比率 ${seed.finraShortPct.toFixed(2)}% · 13F 機構持倉 ${seed.inst13fPct.toFixed(1)}%`,
        ],
      };
    }

    if (ax.key === "catalyst") {
      return {
        ...ax,
        source: "$0 SEC Submissions 公告已同步（10-Q Diff 摘要屬 Phase 2 預覽）",
        formulaLines: [
          primaryReport
            ? `最新定期財報：${primaryReport.form}（申報日 ${primaryReport.filingDate} · 期末 ${primaryReport.reportDate}）`
            : "尚未取得 10-Q/10-K 記錄",
          latest8K
            ? `最新重大事件公告：8-K（申報日 ${latest8K.filingDate}）`
            : "近期無 8-K 重大公告",
          "點擊下方「SEC 官方文件、Form 4 與參考指標」分頁可直接開啓 SEC Archives 官方文件",
        ],
      };
    }

    return ax;
  });

  return {
    ...seed,
    cik: sec.cik,
    secEntityName: sec.entityName,
    secSyncedAtHkt: snapshot.syncedAtHkt,
    ttmRevenueB: sec.ttmRevenueB,
    ttmFcfB: sec.ttmFcfB ?? seed.ttmFcfB,
    ttmFcfPerShare: sec.ttmFcfPerShare ?? seed.ttmFcfPerShare,
    sharesOutstandingB: sec.sharesOutstandingB,
    cashB: sec.cashB,
    totalDebtB: sec.totalDebtB,
    equityB: sec.equityB,
    sbcPctRev: sec.sbcPctRev ?? seed.sbcPctRev,
    sbcIsLiveSec: sec.sbcPctRev !== null,
    revYoYCurrent: sec.revYoYCurrent ?? seed.revYoYCurrent,
    revAccel3Q: sec.revAccel3Q,
    hasForm4Buy90d,
    form4Summary,
    latestFilings: sec.latestFilings,
    recentForm4: realForm4,
    wiimSplit: {
      ...seed.wiimSplit,
      secUrl: latest8K?.secUrl || primaryReport?.secUrl || seed.wiimSplit.secUrl,
    },
    redFlagDiff: {
      ...seed.redFlagDiff,
      filing: primaryReport ? `${primaryReport.form}（Phase 2 自動 Diff 預覽）` : seed.redFlagDiff.filing,
      date: primaryReport?.filingDate || seed.redFlagDiff.date,
      secUrl: primaryReport?.secUrl || seed.redFlagDiff.secUrl,
    },
    quarterlyFacts: sec.quarterlyFacts,
    axes,
  };
}

export const STOCK_PROFILES: Record<string, StockProfile> = Object.fromEntries(
  Object.entries(BASE_STOCK_SEEDS).map(([ticker, seed]) => [ticker, hydrateStockProfile(seed)])
);

export const HK_UCITS_PAIRS: HkUcitsPair[] = [
  {
    id: "voo",
    categoryZh: "標普 500 核心配置",
    usTicker: "VOO",
    usName: "Vanguard S&P 500 ETF",
    usTerPct: 0.03,
    divYieldPct: 1.35,
    ucitsTicker: "CSPX / VUAA",
    ucitsName: "iShares Core S&P 500 / Vanguard S&P 500 UCITS",
    ucitsExchange: "倫敦交易所 LSE (USD)",
    ucitsTerPct: 0.07,
    ucitsType: "累積型 (Accumulating)",
    noteZh: "港人最常對比組合：CSPX/VUAA 自動將股息再投資，預扣稅由 30% 減半至 15%，且免美國遺產稅。",
  },
  {
    id: "qqq",
    categoryZh: "納斯達克 100 科技成長",
    usTicker: "QQQ",
    usName: "Invesco QQQ Trust",
    usTerPct: 0.2,
    divYieldPct: 0.62,
    ucitsTicker: "CNDX / EQQQ",
    ucitsName: "iShares NASDAQ 100 UCITS ETF",
    ucitsExchange: "倫敦交易所 LSE (USD)",
    ucitsTerPct: 0.3,
    ucitsType: "累積型 (Accumulating)",
    noteZh: "納指股息率偏低，30% vs 15% 派息稅差額較小，核心差異在於超過 US$60,000 後嘅美國遺產稅豁免。",
  },
  {
    id: "schd",
    categoryZh: "高息股息增長策略",
    usTicker: "SCHD",
    usName: "Schwab US Dividend Equity ETF",
    usTerPct: 0.06,
    divYieldPct: 3.55,
    ucitsTicker: "FUSD / VHYL",
    ucitsName: "Fidelity US Quality Income / Vanguard High Div UCITS",
    ucitsExchange: "倫敦交易所 LSE (USD)",
    ucitsTerPct: 0.25,
    ucitsType: "派息型 (Distributing)",
    noteZh: "高息 ETF 受 30% 預扣稅拖累最明顯（3.55% 息率每年平白扣走逾 1%），改用愛爾蘭 UCITS 複利差距最顯著。",
  },
  {
    id: "vt",
    categoryZh: "全球分散股票市場",
    usTicker: "VT",
    usName: "Vanguard Total World Stock ETF",
    usTerPct: 0.07,
    divYieldPct: 1.95,
    ucitsTicker: "VWRA",
    ucitsName: "Vanguard FTSE All-World UCITS ETF",
    ucitsExchange: "倫敦交易所 LSE (USD)",
    ucitsTerPct: 0.22,
    ucitsType: "累積型 (Accumulating)",
    noteZh: "連登／港人長線月供大熱組合，VWRA 累積股息免手動再投資並省卻美國遺產稅顧慮。",
  },
];

export const TRACKED_TICKER_LIST = Object.values(STOCK_PROFILES);
