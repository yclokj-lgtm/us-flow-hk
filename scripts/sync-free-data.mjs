#!/usr/bin/env node
/**
 * 美股羅盤 (US Flow HK) — $0 官方公有領域數據同步腳本（零 API Key 即可運作）
 *
 * 100% 合法免費官方來源：
 * 1. US Treasury Daily Par & Real Yield Curve CSV（home.treasury.gov，公有領域）
 * 2. US Treasury Fiscal Data API（Debt to the Penny / TGA 現金餘額 / 平均國債息率）
 * 3. NY Federal Reserve Markets API（EFFR / FOMC 目標利率區間 / SOFR）
 * 4. FRED 聯邦公有領域序列（零 Key 支援公開 CSV；如有 FRED_API_KEY 亦自動支援 JSON API；硬性封鎖第三方版權序列）
 * 5. SEC EDGAR Submissions + CompanyFacts XBRL + Form 4 原始 XML（嚴守 User-Agent 與 >=160ms 限流）
 *
 * 使用方式：
 *   npm run sync
 *   # 或可選附帶環境變數：
 *   SEC_USER_AGENT="USFlowHK/1.0 (you@domain.com)" FRED_API_KEY=... npm run sync
 */

import fs from "node:fs";
import path from "node:path";

const SEC_USER_AGENT =
  process.env.SEC_USER_AGENT || "USFlowHK/1.0 (contact@usflowhk.app)";
const FRED_API_KEY = process.env.FRED_API_KEY || "";
const TIMEOUT_MS = 15000;

// 硬性合規守衛：嚴禁抓取 FRED 上屬第三方版權之序列作商用再分發
const BLOCKED_FRED_SERIES = new Set(["VIXCLS", "SP500", "BAMLH0A0HYM2"]);
const ALLOWED_FRED_SERIES = [
  "DGS10",
  "DGS2",
  "T10Y2Y",
  "DFEDTARL",
  "DFEDTARU",
  "FEDFUNDS",
  "CPILFESL",
  "CPIAUCSL",
  "UNRATE",
  "WALCL",
  "DTWEXBGS",
];

// 與 src/data/marketData.ts 5 隻追蹤標的完全對齊
const TRACKED_CIKS = {
  NVDA: "0001045810",
  MSFT: "0000789019",
  VRT: "0001674101",
  UNH: "0000731766",
  AVGO: "0001730168",
};

const INSURER_TICKERS = new Set(["UNH"]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function formatHktTimestamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute} HKT`;
}

function round(val, digits = 2) {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  const f = Math.pow(10, digits);
  return Math.round(val * f) / f;
}

function parseMmDdYyyyToIso(str) {
  const m = String(str || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

function parseCsvLine(line) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseCsvTable(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^"|"$/g, "").trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = cells[j] ?? "";
    }
    rows.push(row);
  }
  return rows;
}

function toFiniteNumber(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s || s === "." || s.toLowerCase() === "null" || s === "N/A") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

async function fetchWithTimeout(url, options = {}) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/* ============================================================================
 * 1. US Treasury Daily Par & Real Yield Curve CSV
 * ========================================================================== */
async function fetchTreasuryCsv(type) {
  const currentYear = new Date().getUTCFullYear();
  const years = [currentYear, currentYear - 1];
  for (const year of years) {
    const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=${type}&field_tdr_date_value=${year}&page&_format=csv`;
    const res = await fetchWithTimeout(url, {
      headers: { Accept: "text/csv,text/plain,*/*" },
    });
    if (!res.ok) continue;
    const text = await res.text();
    if (!text.includes("Date")) continue;
    const rows = parseCsvTable(text);
    if (rows.length > 0) return { year, url, rows };
  }
  throw new Error(`Treasury CSV (${type}) unavailable for ${years.join("/")}`);
}

async function syncTreasuryYieldCurves() {
  const [parRes, realRes] = await Promise.allSettled([
    fetchTreasuryCsv("daily_treasury_yield_curve"),
    fetchTreasuryCsv("daily_treasury_real_yield_curve"),
  ]);

  let par = null;
  if (parRes.status === "fulfilled") {
    const valid = parRes.value.rows
      .map((r) => ({
        obsDate: parseMmDdYyyyToIso(r.Date),
        m3: toFiniteNumber(r["3 Mo"]),
        y2: toFiniteNumber(r["2 Yr"]),
        y5: toFiniteNumber(r["5 Yr"]),
        y10: toFiniteNumber(r["10 Yr"]),
        y30: toFiniteNumber(r["30 Yr"]),
      }))
      .filter((r) => r.obsDate && r.y10 !== null && r.y2 !== null)
      .sort((a, b) => b.obsDate.localeCompare(a.obsDate));

    if (valid.length > 0) {
      const latest = valid[0];
      const prior = valid[1] || latest;
      const spreadLatest = round(latest.y10 - latest.y2, 2);
      const spreadPrior = round(prior.y10 - prior.y2, 2);
      par = {
        obsDate: latest.obsDate,
        priorDate: prior.obsDate,
        sourceUrl: parRes.value.url,
        y3m: latest.m3,
        y2: latest.y2,
        y5: latest.y5,
        y10: latest.y10,
        y30: latest.y30,
        y10DeltaBps: Math.round((latest.y10 - prior.y10) * 100),
        y2DeltaBps: Math.round((latest.y2 - prior.y2) * 100),
        spread10Y2Y: spreadLatest,
        spread10Y2YDeltaBps: Math.round((spreadLatest - spreadPrior) * 100),
        spread10Y3M: latest.m3 !== null ? round(latest.y10 - latest.m3, 2) : null,
      };
    }
  }

  let real = null;
  if (realRes.status === "fulfilled") {
    const valid = realRes.value.rows
      .map((r) => ({
        obsDate: parseMmDdYyyyToIso(r.Date),
        y5Real: toFiniteNumber(r["5 YR"]),
        y10Real: toFiniteNumber(r["10 YR"]),
        y30Real: toFiniteNumber(r["30 YR"]),
      }))
      .filter((r) => r.obsDate && r.y10Real !== null)
      .sort((a, b) => b.obsDate.localeCompare(a.obsDate));

    if (valid.length > 0) {
      const latest = valid[0];
      const prior = valid[1] || latest;
      real = {
        obsDate: latest.obsDate,
        priorDate: prior.obsDate,
        sourceUrl: realRes.value.url,
        y5Real: latest.y5Real,
        y10Real: latest.y10Real,
        y30Real: latest.y30Real,
        y10RealDeltaBps: Math.round((latest.y10Real - prior.y10Real) * 100),
      };
    }
  }

  return { par, real };
}

/* ============================================================================
 * 2. US Treasury Fiscal Data API (Avg Interest Rates, Debt to Penny, TGA Cash)
 * ========================================================================== */
async function syncFiscalData() {
  const endpoints = {
    avgRates:
      "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/avg_interest_rates?sort=-record_date&page[size]=6",
    debt: "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny?sort=-record_date&page[size]=2",
    tga: "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance?sort=-record_date&page[size]=10",
  };

  const [avgRes, debtRes, tgaRes] = await Promise.allSettled(
    Object.values(endpoints).map(async (url) => {
      const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
  );

  let avgTreasuryRates = [];
  if (avgRes.status === "fulfilled" && Array.isArray(avgRes.value?.data)) {
    avgTreasuryRates = avgRes.value.data.slice(0, 5).map((r) => ({
      recordDate: r.record_date,
      security: r.security_desc,
      ratePct: toFiniteNumber(r.avg_interest_rate_amt),
    }));
  }

  let publicDebt = null;
  if (debtRes.status === "fulfilled" && Array.isArray(debtRes.value?.data) && debtRes.value.data.length > 0) {
    const latest = debtRes.value.data[0];
    const prior = debtRes.value.data[1] || latest;
    const latestAmt = toFiniteNumber(latest.tot_pub_debt_out_amt);
    const priorAmt = toFiniteNumber(prior.tot_pub_debt_out_amt);
    if (latestAmt !== null) {
      publicDebt = {
        obsDate: latest.record_date,
        totalDebtT: round(latestAmt / 1e12, 2),
        deltaB: priorAmt !== null ? round((latestAmt - priorAmt) / 1e9, 1) : 0,
        sourceUrl: "https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/",
      };
    }
  }

  let tgaCash = null;
  if (tgaRes.status === "fulfilled" && Array.isArray(tgaRes.value?.data)) {
    // 注意：Fiscal Data DTS 新版結構下 Opening 與 Closing Balance 行的 close_today_bal 皆為字面 "null"，金額放在 open_today_bal
    const tgaRows = tgaRes.value.data.filter(
      (r) => typeof r.account_type === "string" && r.account_type.includes("Treasury General Account (TGA)")
    );
    const preferred =
      tgaRows.find((r) => r.account_type.includes("Closing Balance") && toFiniteNumber(r.open_today_bal) !== null) ||
      tgaRows.find((r) => toFiniteNumber(r.close_today_bal) !== null) ||
      tgaRows.find((r) => toFiniteNumber(r.open_today_bal) !== null);
    if (preferred) {
      const balM =
        toFiniteNumber(preferred.close_today_bal) ?? toFiniteNumber(preferred.open_today_bal);
      const openMonthM = toFiniteNumber(preferred.open_month_bal);
      if (balM !== null) {
        tgaCash = {
          obsDate: preferred.record_date,
          accountType: preferred.account_type,
          balanceB: round(balM / 1e3, 1),
          monthOpenB: openMonthM !== null ? round(openMonthM / 1e3, 1) : null,
          sourceUrl: "https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/",
        };
      }
    }
  }

  return { avgTreasuryRates, publicDebt, tgaCash };
}

/* ============================================================================
 * 3. NY Federal Reserve Markets API (Official EFFR, Target Band, SOFR)
 * ========================================================================== */
async function syncNyFedRates() {
  const url = "https://markets.newyorkfed.org/api/rates/all/latest.json";
  const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`NY Fed HTTP ${res.status}`);
  const json = await res.json();
  const rates = Array.isArray(json?.refRates) ? json.refRates : [];
  const effrRow = rates.find((r) => r.type === "EFFR");
  const sofrRow = rates.find((r) => r.type === "SOFR");
  return {
    sourceUrl: "https://www.newyorkfed.org/markets/reference-rates/effr",
    effr: effrRow
      ? {
          obsDate: effrRow.effectiveDate,
          ratePct: toFiniteNumber(effrRow.percentRate),
          targetFromPct: toFiniteNumber(effrRow.targetRateFrom),
          targetToPct: toFiniteNumber(effrRow.targetRateTo),
          volumeB: toFiniteNumber(effrRow.volumeInBillions),
        }
      : null,
    sofr: sofrRow
      ? {
          obsDate: sofrRow.effectiveDate,
          ratePct: toFiniteNumber(sofrRow.percentRate),
          volumeB: toFiniteNumber(sofrRow.volumeInBillions),
        }
      : null,
  };
}

/* ============================================================================
 * 4. FRED Public-Domain CSV (Zero API Key) + Optional FRED_API_KEY JSON API
 * ========================================================================== */
async function fetchFredSeries(seriesId) {
  if (BLOCKED_FRED_SERIES.has(seriesId)) {
    throw new Error(`合規攔截：${seriesId} 屬於第三方版權序列，禁止商用再分發`);
  }

  let points = [];
  let mode = "public-csv";

  if (FRED_API_KEY) {
    const apiUrl = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${FRED_API_KEY}&file_type=json&observation_start=2024-01-01`;
    const res = await fetchWithTimeout(apiUrl, { headers: { Accept: "application/json" } });
    if (res.ok) {
      const json = await res.json();
      points = (json.observations || [])
        .map((o) => ({ date: o.date, value: toFiniteNumber(o.value) }))
        .filter((p) => p.date && p.value !== null);
      mode = "fred-json-api";
    }
  }

  if (points.length === 0) {
    const csvUrl = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}&cosd=2024-01-01`;
    const res = await fetchWithTimeout(csvUrl, { headers: { Accept: "text/csv,text/plain,*/*" } });
    if (!res.ok) throw new Error(`FRED CSV ${seriesId} HTTP ${res.status}`);
    const text = await res.text();
    if (!text.startsWith("observation_date")) {
      throw new Error(`FRED CSV ${seriesId} unexpected response`);
    }
    const lines = text.split(/\r?\n/).slice(1);
    for (const line of lines) {
      if (!line.trim()) continue;
      const [date, rawVal] = line.split(",");
      const value = toFiniteNumber(rawVal);
      if (date && value !== null) {
        points.push({ date: date.trim(), value });
      }
    }
    mode = "public-csv";
  }

  points.sort((a, b) => a.date.localeCompare(b.date));
  if (points.length === 0) throw new Error(`FRED ${seriesId} returned 0 valid points`);

  const latest = points[points.length - 1];
  const prior = points.length >= 2 ? points[points.length - 2] : latest;

  return {
    seriesId,
    mode,
    sourceUrl: `https://fred.stlouisfed.org/series/${seriesId}`,
    obsDate: latest.date,
    value: latest.value,
    priorDate: prior.date,
    priorValue: prior.value,
    delta: round(latest.value - prior.value, 4),
    points,
  };
}

function shiftMonthIso(isoDate, deltaMonths) {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${mo}-${m[3]}`;
}

/**
 * 處理 CPI 12 個月 YoY 計算（安全應對 2025-10 美國聯邦撥款中斷缺口）：
 * 從最新有效月份往回尋找最新一對 (t, t-12m) 皆存在的觀測值，同時計算最新月份 MoM%。
 */
function computeCpiMetrics(series) {
  if (!series || !Array.isArray(series.points) || series.points.length === 0) return null;
  const byDate = new Map(series.points.map((p) => [p.date, p.value]));
  const pts = series.points;
  const latest = pts[pts.length - 1];

  // 最新 MoM %
  let momPct = null;
  let momObsDate = null;
  const prevMonthKey = shiftMonthIso(latest.date, -1);
  if (prevMonthKey && byDate.has(prevMonthKey)) {
    const prevVal = byDate.get(prevMonthKey);
    if (prevVal > 0) {
      momPct = round(((latest.value / prevVal) - 1) * 100, 2);
      momObsDate = latest.date;
    }
  }

  // 往回找最新有效 YoY 對 (t, t-12m) 以及前一個有效 YoY 對以計算 YoY 變化
  const validYoYs = [];
  for (let i = pts.length - 1; i >= 0 && validYoYs.length < 2; i--) {
    const cur = pts[i];
    const yrAgoKey = shiftMonthIso(cur.date, -12);
    if (yrAgoKey && byDate.has(yrAgoKey)) {
      const base = byDate.get(yrAgoKey);
      if (base > 0) {
        validYoYs.push({
          obsDate: cur.date,
          baseDate: yrAgoKey,
          yoyPct: round(((cur.value / base) - 1) * 100, 2),
        });
      }
    }
  }

  const latestYoY = validYoYs[0] || null;
  const priorYoY = validYoYs[1] || null;
  const hasAppropriationsGap = latestYoY && latestYoY.obsDate !== latest.date;

  return {
    seriesId: series.seriesId,
    sourceUrl: series.sourceUrl,
    obsDate: latest.date,
    indexValue: latest.value,
    momPct,
    momObsDate,
    yoyObsDate: latestYoY?.obsDate || null,
    yoyBaseDate: latestYoY?.baseDate || null,
    yoyPct: latestYoY?.yoyPct ?? null,
    priorYoYPct: priorYoY?.yoyPct ?? null,
    yoyDeltaPct:
      latestYoY && priorYoY ? round(latestYoY.yoyPct - priorYoY.yoyPct, 2) : null,
    note: hasAppropriationsGap
      ? `最新指數 ${latest.date.slice(0, 7)}（按月 ${momPct !== null ? `${momPct >= 0 ? "+" : ""}${momPct}%` : "—"}）；因 2025-10 聯邦撥款中斷缺口，按年 YoY 採最新完整對比 ${latestYoY.obsDate.slice(0, 7)}`
      : `最新按年 YoY（${latestYoY?.obsDate?.slice(0, 7) || latest.date.slice(0, 7)}）`,
  };
}

/* ============================================================================
 * 5. SEC EDGAR Submissions + CompanyFacts XBRL + Form 4 Raw XML
 * ========================================================================== */
function daysBetween(startIso, endIso) {
  const s = Date.parse(startIso);
  const e = Date.parse(endIso);
  if (Number.isNaN(s) || Number.isNaN(e)) return null;
  return Math.round((e - s) / 86400000);
}

/**
 * 合併多個候選 XBRL 標籤，按最新 end 日期保留有效紀錄（徹底修復 MSFT/VRT/AVGO 2010–2019 舊標籤 bug）
 */
function collectCandidateFacts(namespaceObj, candidateTags, unitKey = "USD") {
  const all = [];
  for (let priority = 0; priority < candidateTags.length; priority++) {
    const tag = candidateTags[priority];
    const items = namespaceObj?.[tag]?.units?.[unitKey];
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (item.form !== "10-Q" && item.form !== "10-K") continue;
      if (typeof item.val !== "number" || !Number.isFinite(item.val) || !item.end) continue;
      all.push({
        tag,
        priority,
        start: item.start || null,
        end: item.end,
        val: item.val,
        filed: item.filed || "",
        form: item.form,
        fy: item.fy || null,
        fp: item.fp || null,
        accn: item.accn || "",
      });
    }
  }
  return all;
}

function getLatestInstantFact(namespaceObj, candidateTags, unitKey = "USD") {
  const all = collectCandidateFacts(namespaceObj, candidateTags, unitKey);
  if (all.length === 0) return null;
  // 按最新 end 日期優先，其次最新 filed 日期，最後候選標籤順位
  all.sort((a, b) => {
    if (b.end !== a.end) return b.end.localeCompare(a.end);
    if (b.filed !== a.filed) return b.filed.localeCompare(a.filed);
    return a.priority - b.priority;
  });
  return all[0];
}

/**
 * 將流量科目（營收、毛利、營運現金流、CapEx、SBC 等）按期間日數分類為 Q / YTD6 / YTD9 / FY，
 * 並反推單季（Q2 = 6M - Q1, Q3 = 9M - 6M, Q4 = FY - 9M），回傳按 endDate 排序之單季 Map。
 */
function buildStandaloneQuarters(namespaceObj, candidateTags, unitKey = "USD") {
  const raw = collectCandidateFacts(namespaceObj, candidateTags, unitKey).filter((f) => f.start);

  const buckets = {
    Q: new Map(),
    YTD6: new Map(),
    YTD9: new Map(),
    FY: new Map(),
  };

  function upsert(bucket, fact) {
    const existing = bucket.get(fact.end);
    if (!existing) {
      bucket.set(fact.end, fact);
      return;
    }
    // 保留最新申報（filed），其次保留較高優先標籤
    if (
      fact.filed > existing.filed ||
      (fact.filed === existing.filed && fact.priority < existing.priority)
    ) {
      bucket.set(fact.end, fact);
    }
  }

  for (const f of raw) {
    const days = daysBetween(f.start, f.end);
    if (days === null) continue;
    if (days >= 70 && days <= 108) upsert(buckets.Q, f);
    else if (days >= 150 && days <= 205) upsert(buckets.YTD6, f);
    else if (days >= 240 && days <= 300) upsert(buckets.YTD9, f);
    else if (days >= 335 && days <= 390) upsert(buckets.FY, f);
  }

  const standalone = new Map();
  for (const [end, fact] of buckets.Q.entries()) {
    standalone.set(end, {
      end,
      start: fact.start,
      val: fact.val,
      form: fact.form,
      filed: fact.filed,
      accn: fact.accn,
      tag: fact.tag,
      derived: false,
    });
  }

  function findPriorEnd(map, targetEnd, minDays = 72, maxDays = 112) {
    let best = null;
    let bestDiff = Infinity;
    for (const [candEnd, fact] of map.entries()) {
      const diff = daysBetween(candEnd, targetEnd);
      if (diff !== null && diff >= minDays && diff <= maxDays) {
        const score = Math.abs(diff - 91);
        if (score < bestDiff) {
          bestDiff = score;
          best = fact;
        }
      }
    }
    return best;
  }

  // 反推 Q2 = YTD6 - Q1（適用於 10-Q 現金流量表僅報 YTD 之情況）
  for (const [end, ytd6] of buckets.YTD6.entries()) {
    if (standalone.has(end)) continue;
    const q1 = findPriorEnd(buckets.Q, end);
    if (q1) {
      standalone.set(end, {
        end,
        start: q1.end,
        val: ytd6.val - q1.val,
        form: ytd6.form,
        filed: ytd6.filed,
        accn: ytd6.accn,
        tag: ytd6.tag,
        derived: true,
      });
    }
  }

  // 反推 Q3 = YTD9 - YTD6
  for (const [end, ytd9] of buckets.YTD9.entries()) {
    if (standalone.has(end)) continue;
    const ytd6 = findPriorEnd(buckets.YTD6, end);
    if (ytd6) {
      standalone.set(end, {
        end,
        start: ytd6.end,
        val: ytd9.val - ytd6.val,
        form: ytd9.form,
        filed: ytd9.filed,
        accn: ytd9.accn,
        tag: ytd9.tag,
        derived: true,
      });
    }
  }

  // 反推 Q4 = FY - YTD9
  for (const [end, fy] of buckets.FY.entries()) {
    if (standalone.has(end)) continue;
    const ytd9 = findPriorEnd(buckets.YTD9, end);
    if (ytd9) {
      standalone.set(end, {
        end,
        start: ytd9.end,
        val: fy.val - ytd9.val,
        form: fy.form,
        filed: fy.filed,
        accn: fy.accn,
        tag: fy.tag,
        derived: true,
      });
    }
  }

  return standalone;
}

function findMatchingEnd(quarterMap, targetEnd, toleranceDays = 10) {
  if (quarterMap.has(targetEnd)) return quarterMap.get(targetEnd);
  let best = null;
  let bestAbs = Infinity;
  for (const [end, fact] of quarterMap.entries()) {
    const d = Math.abs(daysBetween(end, targetEnd) ?? 9999);
    if (d <= toleranceDays && d < bestAbs) {
      bestAbs = d;
      best = fact;
    }
  }
  return best;
}

function findYearAgoQuarter(quarterMap, targetEnd) {
  let best = null;
  let bestDiff = Infinity;
  for (const [end, fact] of quarterMap.entries()) {
    const diff = daysBetween(end, targetEnd);
    if (diff !== null && diff >= 345 && diff <= 385) {
      const score = Math.abs(diff - 365);
      if (score < bestDiff) {
        bestDiff = score;
        best = fact;
      }
    }
  }
  return best;
}

function formatCalendarQuarterLabel(endIso) {
  const m = endIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return endIso;
  const year = m[1];
  const month = Number(m[2]);
  const q = Math.ceil(month / 3);
  return `${year} Q${q}`;
}

function decodeXmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function extractXmlTag(xml, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const m = xml.match(re);
  if (!m) return "";
  // 若內層有 <value>...</value> 則取內層值
  const innerVal = m[1].match(/<value[^>]*>([\s\S]*?)<\/value>/i);
  return decodeXmlEntities((innerVal ? innerVal[1] : m[1]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
}

function parseForm4Xml(xml, meta) {
  const insider = extractXmlTag(xml, "rptOwnerName") || "未列明申報人";
  const officerTitle = extractXmlTag(xml, "officerTitle");
  const isDirector = extractXmlTag(xml, "isDirector") === "1" || extractXmlTag(xml, "isDirector").toLowerCase() === "true";
  const isOfficer = extractXmlTag(xml, "isOfficer") === "1" || extractXmlTag(xml, "isOfficer").toLowerCase() === "true";
  const isTenPct = extractXmlTag(xml, "isTenPercentOwner") === "1";

  let role = officerTitle;
  if (!role) {
    if (isOfficer && isDirector) role = "高管兼董事";
    else if (isDirector) role = "董事 (Director)";
    else if (isTenPct) role = "10% 以上主要股東";
    else role = "公司內部人";
  }

  const aff10b5OneRaw = extractXmlTag(xml, "aff10b5One").toLowerCase();
  const has10b51Footnote = /10b5-1/i.test(xml);
  const is10b51 = aff10b5OneRaw === "1" || aff10b5OneRaw === "true" || has10b51Footnote;

  // 解析所有非衍生證券交易 (<nonDerivativeTransaction>)
  const txBlocks = [
    ...xml.matchAll(/<nonDerivativeTransaction>([\s\S]*?)<\/nonDerivativeTransaction>/gi),
  ].map((m) => m[1]);

  // 若無非衍生交易，檢查衍生交易 (<derivativeTransaction>)
  const derivBlocks =
    txBlocks.length === 0
      ? [...xml.matchAll(/<derivativeTransaction>([\s\S]*?)<\/derivativeTransaction>/gi)].map(
          (m) => m[1]
        )
      : [];

  const blocks = txBlocks.length > 0 ? txBlocks : derivBlocks;
  const parsedTxs = blocks
    .map((block) => {
      const code = extractXmlTag(block, "transactionCode").toUpperCase();
      const txDate = extractXmlTag(block, "transactionDate");
      const shares = toFiniteNumber(extractXmlTag(block, "transactionShares")) ?? 0;
      const price = toFiniteNumber(extractXmlTag(block, "transactionPricePerShare"));
      return { code, txDate, shares, price };
    })
    .filter((t) => t.code);

  if (parsedTxs.length === 0) {
    return {
      ticker: meta.ticker,
      insider,
      role,
      transactionCode: "OTHER",
      shares: 0,
      price: null,
      valueUsd: 0,
      is10b51,
      filingDate: meta.filingDate,
      transactionDate: meta.reportDate || meta.filingDate,
      accessionNumber: meta.accessionNumber,
      secUrl: meta.secUrl,
    };
  }

  // 優先偵測公開市場買入 (P)，其次公開市場賣出 (S)，否則取首筆交易代碼
  const preferredCode =
    parsedTxs.find((t) => t.code === "P")?.code ||
    parsedTxs.find((t) => t.code === "S")?.code ||
    parsedTxs[0].code;

  const matching = parsedTxs.filter((t) => t.code === preferredCode);
  const totalShares = matching.reduce((sum, t) => sum + t.shares, 0);
  let totalValue = 0;
  let weightedPriceSum = 0;
  let pricedShares = 0;
  for (const t of matching) {
    if (t.price !== null && t.price > 0 && t.shares > 0) {
      totalValue += t.shares * t.price;
      weightedPriceSum += t.shares * t.price;
      pricedShares += t.shares;
    }
  }
  const avgPrice = pricedShares > 0 ? round(weightedPriceSum / pricedShares, 2) : null;

  return {
    ticker: meta.ticker,
    insider,
    role,
    transactionCode: preferredCode,
    shares: Math.round(totalShares),
    price: avgPrice,
    valueUsd: Math.round(totalValue),
    is10b51,
    filingDate: meta.filingDate,
    transactionDate: matching[0]?.txDate || meta.reportDate || meta.filingDate,
    accessionNumber: meta.accessionNumber,
    secUrl: meta.secUrl,
  };
}

function buildSecArchiveUrl(cik10, accessionNumber, primaryDocument) {
  const intCik = String(Number(cik10));
  const accnNoDashes = String(accessionNumber || "").replaceAll("-", "");
  const cleanDoc = String(primaryDocument || "").replace(/^\/+/, "");
  return `https://www.sec.gov/Archives/edgar/data/${intCik}/${accnNoDashes}/${cleanDoc}`;
}

function stripXsltPrefix(primaryDocument) {
  const s = String(primaryDocument || "");
  const idx = s.lastIndexOf("/");
  return idx >= 0 ? s.slice(idx + 1) : s;
}

async function syncSecTicker(ticker, cik10) {
  const headers = {
    "User-Agent": SEC_USER_AGENT,
    Accept: "application/json",
  };

  // 1) Submissions API
  await sleep(165);
  const subUrl = `https://data.sec.gov/submissions/CIK${cik10}.json`;
  const subRes = await fetchWithTimeout(subUrl, { headers });
  if (!subRes.ok) throw new Error(`SEC Submissions ${ticker} HTTP ${subRes.status}`);
  const subJson = await subRes.json();

  const recent = subJson?.filings?.recent || {};
  const forms = recent.form || [];
  const filingDates = recent.filingDate || [];
  const reportDates = recent.reportDate || [];
  const accns = recent.accessionNumber || [];
  const primaryDocs = recent.primaryDocument || [];

  const latestByForm = {};
  const form4Candidates = [];

  for (let i = 0; i < forms.length; i++) {
    const f = forms[i];
    const entry = {
      form: f,
      filingDate: filingDates[i] || "",
      reportDate: reportDates[i] || "",
      accessionNumber: accns[i] || "",
      primaryDocument: primaryDocs[i] || "",
      secUrl: buildSecArchiveUrl(cik10, accns[i], primaryDocs[i]),
    };
    if ((f === "10-K" || f === "10-Q" || f === "8-K") && !latestByForm[f]) {
      latestByForm[f] = entry;
    }
    if (f === "4" && form4Candidates.length < 3) {
      form4Candidates.push(entry);
    }
  }

  const latestFilings = [
    latestByForm["10-Q"],
    latestByForm["10-K"],
    latestByForm["8-K"],
    ...form4Candidates,
  ]
    .filter(Boolean)
    .map(({ form, filingDate, reportDate, accessionNumber, secUrl }) => ({
      form,
      filingDate,
      reportDate,
      accessionNumber,
      secUrl,
    }));

  // 2) CompanyFacts XBRL API
  await sleep(165);
  const factsUrl = `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik10}.json`;
  const factsRes = await fetchWithTimeout(factsUrl, { headers });
  if (!factsRes.ok) throw new Error(`SEC CompanyFacts ${ticker} HTTP ${factsRes.status}`);
  const factsJson = await factsRes.json();

  const usGaap = factsJson?.facts?.["us-gaap"] || {};
  const dei = factsJson?.facts?.dei || {};

  const revQuarters = buildStandaloneQuarters(usGaap, [
    "Revenues",
    "RevenueFromContractWithCustomerExcludingAssessedTax",
    "RevenueFromContractWithCustomerIncludingAssessedTax",
    "SalesRevenueNet",
  ]);
  const gpQuarters = buildStandaloneQuarters(usGaap, ["GrossProfit"]);
  const cogsQuarters = buildStandaloneQuarters(usGaap, [
    "CostOfGoodsAndServicesSold",
    "CostOfRevenue",
  ]);
  const opIncQuarters = buildStandaloneQuarters(usGaap, ["OperatingIncomeLoss"]);
  const niQuarters = buildStandaloneQuarters(usGaap, ["NetIncomeLoss", "ProfitLoss"]);
  const ocfQuarters = buildStandaloneQuarters(usGaap, [
    "NetCashProvidedByUsedInOperatingActivities",
  ]);
  const capexQuarters = buildStandaloneQuarters(usGaap, [
    "PaymentsToAcquirePropertyPlantAndEquipment",
    "PaymentsToAcquireProductiveAssets",
  ]);
  const sbcQuarters = buildStandaloneQuarters(usGaap, [
    "ShareBasedCompensation",
    "AllocatedShareBasedCompensationExpense",
  ]);

  // 排序全部單季營收（最新在前）並取近 4 季
  const sortedRevEnds = [...revQuarters.keys()].sort((a, b) => a.localeCompare(b));
  const last4Ends = sortedRevEnds.slice(-4);

  const isInsurer = INSURER_TICKERS.has(ticker);

  const quarterlyFacts = last4Ends.map((end) => {
    const rev = revQuarters.get(end);
    const revPrevYr = findYearAgoQuarter(revQuarters, end);
    const revYoY =
      revPrevYr && revPrevYr.val > 0
        ? round(((rev.val / revPrevYr.val) - 1) * 100, 1)
        : null;

    let grossMargin = null;
    if (!isInsurer) {
      const gp = findMatchingEnd(gpQuarters, end);
      if (gp && rev.val > 0) {
        grossMargin = round((gp.val / rev.val) * 100, 1);
      } else {
        const cogs = findMatchingEnd(cogsQuarters, end);
        if (cogs && rev.val > 0 && cogs.val < rev.val) {
          grossMargin = round(((rev.val - cogs.val) / rev.val) * 100, 1);
        }
      }
    }

    const opInc = findMatchingEnd(opIncQuarters, end);
    const operatingMargin =
      opInc && rev.val > 0 ? round((opInc.val / rev.val) * 100, 1) : null;

    const ocf = findMatchingEnd(ocfQuarters, end);
    const capex = findMatchingEnd(capexQuarters, end);
    const ocfB = ocf ? round(ocf.val / 1e9, 2) : null;
    const capexB = capex ? round(Math.abs(capex.val) / 1e9, 2) : null;
    const fcfB =
      ocf !== null && capex !== null
        ? round((ocf.val - Math.abs(capex.val)) / 1e9, 2)
        : ocf !== null
        ? round(ocf.val / 1e9, 2)
        : null;

    return {
      period: formatCalendarQuarterLabel(end),
      endDate: end,
      form: rev.form,
      revenueB: round(rev.val / 1e9, 2),
      revYoY,
      grossMargin,
      operatingMargin,
      ocfB,
      capexB,
      fcfB,
    };
  });

  // 計算 TTM 指標
  const ttmRevB = round(
    quarterlyFacts.reduce((acc, q) => acc + (q.revenueB || 0), 0),
    2
  );
  const fcfValidCount = quarterlyFacts.filter((q) => q.fcfB !== null).length;
  const ttmFcfB =
    fcfValidCount === 4
      ? round(
          quarterlyFacts.reduce((acc, q) => acc + (q.fcfB || 0), 0),
          2
        )
      : null;

  // 股數（優先 dei.EntityCommonStockSharesOutstanding，其次稀釋加權股數）
  const deiShares = getLatestInstantFact(dei, ["EntityCommonStockSharesOutstanding"], "shares");
  const dilutedShares = getLatestInstantFact(
    usGaap,
    ["WeightedAverageNumberOfDilutedSharesOutstanding"],
    "shares"
  );
  const chosenShares = deiShares || dilutedShares;
  const sharesOutstandingB = chosenShares ? round(chosenShares.val / 1e9, 3) : null;

  const ttmFcfPerShare =
    ttmFcfB !== null && sharesOutstandingB && sharesOutstandingB > 0
      ? round(ttmFcfB / sharesOutstandingB, 2)
      : null;

  // 營收加速判定（最近 3 季 YoY 遞增）
  const last3YoY = quarterlyFacts.slice(-3).map((q) => q.revYoY);
  const revYoYCurrent = quarterlyFacts[quarterlyFacts.length - 1]?.revYoY ?? null;
  const revAccel3Q =
    last3YoY.length === 3 &&
    last3YoY.every((v) => v !== null) &&
    last3YoY[0] < last3YoY[1] &&
    last3YoY[1] < last3YoY[2];

  // TTM SBC / Revenue
  const sbcLast4 = last4Ends
    .map((end) => findMatchingEnd(sbcQuarters, end)?.val ?? null)
    .filter((v) => v !== null);
  const sbcPctRev =
    sbcLast4.length === 4 && ttmRevB > 0
      ? round((sbcLast4.reduce((a, b) => a + b, 0) / (ttmRevB * 1e9)) * 100, 1)
      : null;

  // 最新單季 Net Income & 資產負債表
  const latestRevEnd = last4Ends[last4Ends.length - 1];
  const latestNi = latestRevEnd ? findMatchingEnd(niQuarters, latestRevEnd) : null;
  const cashFact = getLatestInstantFact(usGaap, [
    "CashAndCashEquivalentsAtCarryingValue",
    "CashCashEquivalentsAndShortTermInvestments",
  ]);
  const equityFact = getLatestInstantFact(usGaap, [
    "StockholdersEquity",
    "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
  ]);
  const ltDebtFact = getLatestInstantFact(usGaap, ["LongTermDebt"]);
  const ltDebtNcFact = getLatestInstantFact(usGaap, ["LongTermDebtNoncurrent"]);
  const debtCurFact = getLatestInstantFact(usGaap, ["DebtCurrent"]);

  let totalDebtVal = null;
  if (ltDebtFact && (!ltDebtNcFact || ltDebtFact.end >= ltDebtNcFact.end)) {
    totalDebtVal = ltDebtFact.val;
  } else if (ltDebtNcFact) {
    totalDebtVal =
      ltDebtNcFact.val +
      (debtCurFact && debtCurFact.end === ltDebtNcFact.end ? debtCurFact.val : 0);
  }

  // 3) 解析最新 2 筆 Form 4 原始 XML（必須移除 xslF345X06/ 前綴）
  const recentForm4 = [];
  for (const f4 of form4Candidates.slice(0, 2)) {
    try {
      await sleep(165);
      const rawXmlFile = stripXsltPrefix(f4.primaryDocument);
      const rawXmlUrl = buildSecArchiveUrl(cik10, f4.accessionNumber, rawXmlFile);
      const xmlRes = await fetchWithTimeout(rawXmlUrl, {
        headers: {
          "User-Agent": SEC_USER_AGENT,
          Accept: "application/xml,text/xml,*/*",
        },
      });
      if (!xmlRes.ok) {
        console.warn(`! SEC Form 4 XML ${ticker} (${f4.accessionNumber}) HTTP ${xmlRes.status}`);
        continue;
      }
      const xmlText = await xmlRes.text();
      recentForm4.push(
        parseForm4Xml(xmlText, {
          ticker,
          filingDate: f4.filingDate,
          reportDate: f4.reportDate,
          accessionNumber: f4.accessionNumber,
          secUrl: f4.secUrl,
        })
      );
    } catch (err) {
      console.warn(`! SEC Form 4 XML ${ticker} 解析失敗：${err.message}`);
    }
  }

  return {
    ticker,
    cik: cik10,
    entityName: subJson?.name || factsJson?.entityName || ticker,
    fiscalYearEnd: subJson?.fiscalYearEnd || null,
    sic: subJson?.sic || null,
    latestFilings,
    quarterlyFacts,
    ttmRevenueB: ttmRevB,
    ttmFcfB,
    ttmFcfPerShare,
    sharesOutstandingB,
    revYoYCurrent,
    revAccel3Q,
    sbcPctRev,
    netIncomeLatestB: latestNi ? round(latestNi.val / 1e9, 2) : null,
    cashB: cashFact ? round(cashFact.val / 1e9, 2) : null,
    totalDebtB: totalDebtVal !== null ? round(totalDebtVal / 1e9, 2) : null,
    equityB: equityFact ? round(equityFact.val / 1e9, 2) : null,
    recentForm4,
  };
}

/* ============================================================================
 * Main Orchestration
 * ========================================================================== */
async function main() {
  const outPath = path.join(process.cwd(), "src", "data", "live-snapshot.json");
  let prev = null;
  if (fs.existsSync(outPath)) {
    try {
      prev = JSON.parse(fs.readFileSync(outPath, "utf8"));
    } catch {
      prev = null;
    }
  }

  console.log("🚀 開始同步 $0 官方公有領域數據（US Treasury + NY Fed + FRED + SEC EDGAR）...");

  // 並行抓取所有宏觀官方 API
  const [treasuryRes, fiscalRes, nyFedRes, ...fredResults] = await Promise.allSettled([
    syncTreasuryYieldCurves(),
    syncFiscalData(),
    syncNyFedRates(),
    ...ALLOWED_FRED_SERIES.map((id) => fetchFredSeries(id)),
  ]);

  const fredMap = {};
  for (let i = 0; i < ALLOWED_FRED_SERIES.length; i++) {
    const id = ALLOWED_FRED_SERIES[i];
    const r = fredResults[i];
    if (r.status === "fulfilled") {
      fredMap[id] = r.value;
    } else {
      console.warn(`! FRED ${id} 失敗：${r.reason?.message || r.reason}`);
    }
  }

  const treasury =
    treasuryRes.status === "fulfilled" ? treasuryRes.value : { par: null, real: null };
  if (treasuryRes.status === "rejected") {
    console.warn(`! US Treasury CSV 失敗：${treasuryRes.reason?.message}`);
  } else {
    console.log(
      `✓ US Treasury Yield Curve 同步成功（Par ${treasury.par?.obsDate || "N/A"}: 10Y=${treasury.par?.y10}%, 10Y-2Y=${treasury.par?.spread10Y2Y}%, Real 10Y=${treasury.real?.y10Real}%）`
    );
  }

  const fiscal =
    fiscalRes.status === "fulfilled"
      ? fiscalRes.value
      : { avgTreasuryRates: [], publicDebt: null, tgaCash: null };
  if (fiscalRes.status === "rejected") {
    console.warn(`! US Treasury Fiscal Data 失敗：${fiscalRes.reason?.message}`);
  } else {
    console.log(
      `✓ US Treasury Fiscal Data 同步成功（Debt=$${fiscal.publicDebt?.totalDebtT ?? "N/A"}T, TGA=$${fiscal.tgaCash?.balanceB ?? "N/A"}B）`
    );
  }

  const nyFed = nyFedRes.status === "fulfilled" ? nyFedRes.value : null;
  if (nyFedRes.status === "rejected") {
    console.warn(`! NY Fed Markets API 失敗：${nyFedRes.reason?.message}`);
  } else {
    console.log(
      `✓ NY Fed 同步成功（EFFR=${nyFed.effr?.ratePct}%, Target=${nyFed.effr?.targetFromPct}-${nyFed.effr?.targetToPct}%, SOFR=${nyFed.sofr?.ratePct}%）`
    );
  }

  console.log(`✓ FRED 聯邦公有領域同步成功（${Object.keys(fredMap).length}/${ALLOWED_FRED_SERIES.length} 序列）`);

  // 組合標準化 macro 區塊（優先 US Treasury / NY Fed，並以 FRED 與舊快照作備援）
  const par = treasury.par;
  const real = treasury.real;
  const dgs10 = fredMap.DGS10;
  const dgs2 = fredMap.DGS2;
  const t10y2y = fredMap.T10Y2Y;
  const coreCpi = computeCpiMetrics(fredMap.CPILFESL);
  const headlineCpi = computeCpiMetrics(fredMap.CPIAUCSL);

  const prevMacro = prev?.macro || {};

  const treasury10Y = par
    ? {
        value: par.y10,
        deltaBps: par.y10DeltaBps,
        obsDate: par.obsDate,
        priorDate: par.priorDate,
        source: "US Treasury Par Curve",
        sourceUrl: par.sourceUrl,
      }
    : dgs10
    ? {
        value: dgs10.value,
        deltaBps: Math.round((dgs10.delta || 0) * 100),
        obsDate: dgs10.obsDate,
        priorDate: dgs10.priorDate,
        source: "FRED DGS10",
        sourceUrl: dgs10.sourceUrl,
      }
    : prevMacro.treasury10Y || null;

  const treasury2Y = par
    ? {
        value: par.y2,
        deltaBps: par.y2DeltaBps,
        obsDate: par.obsDate,
        source: "US Treasury Par Curve",
        sourceUrl: par.sourceUrl,
      }
    : dgs2
    ? {
        value: dgs2.value,
        deltaBps: Math.round((dgs2.delta || 0) * 100),
        obsDate: dgs2.obsDate,
        source: "FRED DGS2",
        sourceUrl: dgs2.sourceUrl,
      }
    : prevMacro.treasury2Y || null;

  const spread10Y2Y = par
    ? {
        value: par.spread10Y2Y,
        deltaBps: par.spread10Y2YDeltaBps,
        obsDate: par.obsDate,
        source: "US Treasury (10Y−2Y)",
        sourceUrl: par.sourceUrl,
      }
    : t10y2y
    ? {
        value: t10y2y.value,
        deltaBps: Math.round((t10y2y.delta || 0) * 100),
        obsDate: t10y2y.obsDate,
        source: "FRED T10Y2Y",
        sourceUrl: t10y2y.sourceUrl,
      }
    : prevMacro.spread10Y2Y || null;

  const realYield10Y = real
    ? {
        value: real.y10Real,
        deltaBps: real.y10RealDeltaBps,
        obsDate: real.obsDate,
        source: "US Treasury TIPS Real Curve",
        sourceUrl: real.sourceUrl,
      }
    : prevMacro.realYield10Y || null;

  const breakeven10Y =
    treasury10Y && realYield10Y
      ? {
          value: round(treasury10Y.value - realYield10Y.value, 2),
          obsDate: realYield10Y.obsDate,
        }
      : prevMacro.breakeven10Y || null;

  const targetLow =
    nyFed?.effr?.targetFromPct ?? fredMap.DFEDTARL?.value ?? prevMacro.fedTargetRange?.lowPct ?? null;
  const targetHigh =
    nyFed?.effr?.targetToPct ?? fredMap.DFEDTARU?.value ?? prevMacro.fedTargetRange?.highPct ?? null;

  const macro = {
    treasury10Y,
    treasury2Y,
    spread10Y2Y,
    treasury3M: par?.y3m ?? prevMacro.treasury3M ?? null,
    treasury30Y: par?.y30 ?? prevMacro.treasury30Y ?? null,
    realYield10Y,
    breakeven10Y,
    effr: nyFed?.effr
      ? {
          ...nyFed.effr,
          source: "NY Fed Markets API",
          sourceUrl: nyFed.sourceUrl,
        }
      : prevMacro.effr || null,
    sofr: nyFed?.sofr || prevMacro.sofr || null,
    fedTargetRange:
      targetLow !== null && targetHigh !== null
        ? {
            lowPct: targetLow,
            highPct: targetHigh,
            obsDate: nyFed?.effr?.obsDate || fredMap.DFEDTARU?.obsDate || null,
            source: nyFed?.effr ? "NY Fed FOMC Target" : "FRED DFEDTARL/U",
            sourceUrl: nyFed?.sourceUrl || "https://fred.stlouisfed.org/series/DFEDTARU",
          }
        : prevMacro.fedTargetRange || null,
    fedFundsMonthly: fredMap.FEDFUNDS
      ? {
          value: fredMap.FEDFUNDS.value,
          obsDate: fredMap.FEDFUNDS.obsDate,
          delta: fredMap.FEDFUNDS.delta,
          sourceUrl: fredMap.FEDFUNDS.sourceUrl,
        }
      : prevMacro.fedFundsMonthly || null,
    coreCpiYoY: coreCpi || prevMacro.coreCpiYoY || null,
    headlineCpiYoY: headlineCpi || prevMacro.headlineCpiYoY || null,
    unemploymentRate: fredMap.UNRATE
      ? {
          value: fredMap.UNRATE.value,
          delta: round(fredMap.UNRATE.delta, 1),
          obsDate: fredMap.UNRATE.obsDate,
          sourceUrl: fredMap.UNRATE.sourceUrl,
        }
      : prevMacro.unemploymentRate || null,
    publicDebtT: fiscal.publicDebt || prevMacro.publicDebtT || null,
    tgaCashB: fiscal.tgaCash || prevMacro.tgaCashB || null,
    fedBalanceSheetT: fredMap.WALCL
      ? {
          valueT: round(fredMap.WALCL.value / 1e6, 3),
          deltaB: round((fredMap.WALCL.delta || 0) / 1e3, 1),
          obsDate: fredMap.WALCL.obsDate,
          sourceUrl: fredMap.WALCL.sourceUrl,
        }
      : prevMacro.fedBalanceSheetT || null,
    usdBroadIndex: fredMap.DTWEXBGS
      ? {
          value: round(fredMap.DTWEXBGS.value, 2),
          delta: round(fredMap.DTWEXBGS.delta, 2),
          obsDate: fredMap.DTWEXBGS.obsDate,
          sourceUrl: fredMap.DTWEXBGS.sourceUrl,
        }
      : prevMacro.usdBroadIndex || null,
    avgTreasuryRates:
      fiscal.avgTreasuryRates.length > 0
        ? fiscal.avgTreasuryRates
        : prevMacro.avgTreasuryRates || [],
  };

  // 順序抓取 5 隻追蹤美股之 SEC EDGAR（嚴守 >=160ms 限流）
  const sec = { ...(prev?.sec || {}) };
  let secOkCount = 0;
  for (const [ticker, cik10] of Object.entries(TRACKED_CIKS)) {
    try {
      const data = await syncSecTicker(ticker, cik10);
      sec[ticker] = data;
      secOkCount++;
      const lastQ = data.quarterlyFacts[data.quarterlyFacts.length - 1];
      console.log(
        `✓ SEC EDGAR ${ticker} (${data.entityName}) 同步成功 — 最新季 ${lastQ?.endDate} 營收 $${lastQ?.revenueB}B (YoY ${lastQ?.revYoY}%), TTM FCF $${data.ttmFcfB}B ($${data.ttmFcfPerShare}/股), Form 4 解析 ${data.recentForm4.length} 筆`
      );
    } catch (err) {
      console.warn(`! SEC ${ticker} 同步失敗（保留舊快照）：${err.message}`);
    }
  }

  const now = new Date();
  const snapshot = {
    schemaVersion: 2,
    syncedAtUtc: now.toISOString(),
    syncedAtHkt: formatHktTimestamp(now),
    sources: {
      treasuryYieldCurve: {
        ok: Boolean(par),
        obsDate: par?.obsDate || null,
      },
      treasuryRealYield: {
        ok: Boolean(real),
        obsDate: real?.obsDate || null,
      },
      fiscalData: {
        ok: Boolean(fiscal.publicDebt || fiscal.tgaCash),
        obsDate: fiscal.publicDebt?.obsDate || fiscal.tgaCash?.obsDate || null,
      },
      nyFed: {
        ok: Boolean(nyFed?.effr),
        obsDate: nyFed?.effr?.obsDate || null,
      },
      fred: {
        ok: Object.keys(fredMap).length > 0,
        mode: FRED_API_KEY ? "fred-json-api" : "public-csv",
        seriesCount: Object.keys(fredMap).length,
      },
      sec: {
        ok: secOkCount > 0,
        tickersSynced: secOkCount,
        tickersTotal: Object.keys(TRACKED_CIKS).length,
      },
    },
    macro,
    sec,
  };

  const forceWrite = process.argv.includes("--force");
  const prevPayload = prev ? JSON.stringify({ macro: prev.macro, sec: prev.sec }) : null;
  const nextPayload = JSON.stringify({ macro: snapshot.macro, sec: snapshot.sec });

  if (!forceWrite && prevPayload === nextPayload) {
    console.log(
      `✓ 官方數據無變動，保留原時間戳（${prev?.syncedAtHkt || "N/A"}），跳過覆寫：${outPath}`
    );
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
  console.log(`✅ 已寫入快照：${outPath}（${snapshot.syncedAtHkt}）`);
}

main().catch((err) => {
  console.error("❌ 同步腳本發生未預期錯誤：", err);
  process.exitCode = 1;
});
