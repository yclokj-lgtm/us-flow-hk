import { NextResponse } from "next/server";
import {
  MACRO_INDICATORS,
  SNAPSHOT_META,
  type MacroIndicator,
} from "@/data/marketData";

// 硬性合規守衛：嚴禁請求第三方版權 FRED 序列
const BLOCKED_FRED_SERIES = new Set(["VIXCLS", "SP500", "BAMLH0A0HYM2"]);
const TIMEOUT_MS = 8000;

function formatHkt(date = new Date()): string {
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

function toFiniteNumber(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s || s === "." || s.toLowerCase() === "null") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function parseMmDdYyyyToIso(str: string): string | null {
  const m = str.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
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

function formatBps(bps: number): string {
  if (bps === 0) return "0 bps（持平）";
  return `${bps > 0 ? "+" : ""}${bps} bps`;
}

async function fetchTreasuryParCurve() {
  const yearNow = new Date().getUTCFullYear();
  for (const year of [yearNow, yearNow - 1]) {
    const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${year}&page&_format=csv`;
    const res = await fetch(url, {
      headers: { Accept: "text/csv,text/plain,*/*" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) continue;
    const text = await res.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2 || !lines[0].includes("Date")) continue;
    const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^"|"$/g, ""));
    const idxDate = headers.indexOf("Date");
    const idx2Y = headers.indexOf("2 Yr");
    const idx10Y = headers.indexOf("10 Yr");
    const idx3M = headers.indexOf("3 Mo");
    const idx30Y = headers.indexOf("30 Yr");

    const rows = lines
      .slice(1)
      .map((line) => {
        const c = parseCsvLine(line);
        return {
          obsDate: parseMmDdYyyyToIso(c[idxDate] || ""),
          y3m: idx3M >= 0 ? toFiniteNumber(c[idx3M]) : null,
          y2: idx2Y >= 0 ? toFiniteNumber(c[idx2Y]) : null,
          y10: idx10Y >= 0 ? toFiniteNumber(c[idx10Y]) : null,
          y30: idx30Y >= 0 ? toFiniteNumber(c[idx30Y]) : null,
        };
      })
      .filter(
        (r): r is { obsDate: string; y3m: number | null; y2: number; y10: number; y30: number | null } =>
          Boolean(r.obsDate && r.y10 !== null && r.y2 !== null)
      )
      .sort((a, b) => b.obsDate.localeCompare(a.obsDate));

    if (rows.length > 0) {
      const latest = rows[0];
      const prior = rows[1] || latest;
      const spread = Math.round((latest.y10 - latest.y2) * 100) / 100;
      const priorSpread = Math.round((prior.y10 - prior.y2) * 100) / 100;
      return {
        obsDate: latest.obsDate,
        sourceUrl: url,
        y3m: latest.y3m,
        y2: latest.y2,
        y10: latest.y10,
        y30: latest.y30,
        y10DeltaBps: Math.round((latest.y10 - prior.y10) * 100),
        spread,
        spreadDeltaBps: Math.round((spread - priorSpread) * 100),
      };
    }
  }
  return null;
}

async function fetchNyFedLatest() {
  const res = await fetch("https://markets.newyorkfed.org/api/rates/all/latest.json", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    refRates?: Array<{
      type?: string;
      effectiveDate?: string;
      percentRate?: number;
      targetRateFrom?: number;
      targetRateTo?: number;
    }>;
  };
  const rates = json.refRates || [];
  const effr = rates.find((r) => r.type === "EFFR");
  const sofr = rates.find((r) => r.type === "SOFR");
  if (!effr) return null;
  return {
    obsDate: effr.effectiveDate || "",
    effrPct: toFiniteNumber(effr.percentRate),
    targetFrom: toFiniteNumber(effr.targetRateFrom),
    targetTo: toFiniteNumber(effr.targetRateTo),
    sofrPct: sofr ? toFiniteNumber(sofr.percentRate) : null,
    sofrDate: sofr?.effectiveDate || "",
    sourceUrl: "https://www.newyorkfed.org/markets/reference-rates/effr",
  };
}

function shiftMonthIso(isoDate: string, deltaMonths: number): string | null {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + deltaMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${m[3]}`;
}

async function fetchFredCoreCpi(seriesId: string) {
  if (BLOCKED_FRED_SERIES.has(seriesId)) {
    throw new Error(`Blocked third-party FRED series: ${seriesId}`);
  }
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}&cosd=2024-01-01`;
  const res = await fetch(url, {
    headers: { Accept: "text/csv,text/plain,*/*" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const text = await res.text();
  if (!text.startsWith("observation_date")) return null;

  const pts: Array<{ date: string; value: number }> = [];
  for (const line of text.split(/\r?\n/).slice(1)) {
    const [d, v] = line.split(",");
    const n = toFiniteNumber(v);
    if (d && n !== null) pts.push({ date: d.trim(), value: n });
  }
  pts.sort((a, b) => a.date.localeCompare(b.date));
  if (pts.length === 0) return null;

  const byDate = new Map(pts.map((p) => [p.date, p.value]));
  const latest = pts[pts.length - 1];
  const prevMonthKey = shiftMonthIso(latest.date, -1);
  const prevMonthVal = prevMonthKey ? byDate.get(prevMonthKey) : undefined;
  const momPct =
    prevMonthVal && prevMonthVal > 0
      ? Math.round(((latest.value / prevMonthVal) - 1) * 10000) / 100
      : null;

  const validYoYs: Array<{ obsDate: string; yoyPct: number }> = [];
  for (let i = pts.length - 1; i >= 0 && validYoYs.length < 2; i--) {
    const cur = pts[i];
    const yrAgoKey = shiftMonthIso(cur.date, -12);
    const base = yrAgoKey ? byDate.get(yrAgoKey) : undefined;
    if (base && base > 0) {
      validYoYs.push({
        obsDate: cur.date,
        yoyPct: Math.round(((cur.value / base) - 1) * 10000) / 100,
      });
    }
  }
  const latestYoY = validYoYs[0];
  const priorYoY = validYoYs[1];
  if (!latestYoY) return null;

  return {
    obsDate: latest.date,
    yoyObsDate: latestYoY.obsDate,
    yoyPct: latestYoY.yoyPct,
    yoyDelta: priorYoY ? Math.round((latestYoY.yoyPct - priorYoY.yoyPct) * 100) / 100 : 0,
    momPct,
    sourceUrl: `https://fred.stlouisfed.org/series/${seriesId}`,
    hasGap: latestYoY.obsDate !== latest.date,
  };
}

export async function GET() {
  const [parRes, nyFedRes, cpiRes] = await Promise.allSettled([
    fetchTreasuryParCurve(),
    fetchNyFedLatest(),
    fetchFredCoreCpi("CPILFESL"),
  ]);

  const par = parRes.status === "fulfilled" ? parRes.value : null;
  const nyFed = nyFedRes.status === "fulfilled" ? nyFedRes.value : null;
  const cpi = cpiRes.status === "fulfilled" ? cpiRes.value : null;

  const liveSuccessCount = [par, nyFed, cpi].filter(Boolean).length;
  const now = new Date();

  if (liveSuccessCount === 0) {
    return NextResponse.json(
      {
        ok: true,
        sourceMode: "snapshot-fallback" as const,
        syncedAtUtc: SNAPSHOT_META.syncedAtUtc,
        syncedAtHkt: SNAPSHOT_META.syncedAtHkt,
        indicators: MACRO_INDICATORS,
        treasurySummary: null,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  }

  const indicators: MacroIndicator[] = [
    par
      ? {
          seriesId: "DGS10",
          label: "10 年美債孳息率",
          value: `${par.y10.toFixed(2)}%`,
          delta: formatBps(par.y10DeltaBps),
          tone: par.y10DeltaBps < 0 ? "positive" : par.y10DeltaBps > 0 ? "negative" : "neutral",
          source: "US Treasury Par Curve",
          obsDate: par.obsDate,
          sourceUrl: par.sourceUrl,
          isLiveOfficial: true,
          note:
            par.y10 >= 4.75
              ? `長債息企於 ${par.y10.toFixed(2)}% 偏高區間，留意高估值科技股折現率壓力`
              : "長債息處中性區間，估值壓力可控",
        }
      : MACRO_INDICATORS[0],
    par
      ? {
          seriesId: "T10Y2Y",
          label: "10Y − 2Y 孳息利差",
          value: `${par.spread >= 0 ? "+" : ""}${par.spread.toFixed(2)}%`,
          delta: formatBps(par.spreadDeltaBps),
          tone: par.spread >= 0 ? "positive" : "negative",
          source: "US Treasury (10Y−2Y)",
          obsDate: par.obsDate,
          sourceUrl: par.sourceUrl,
          isLiveOfficial: true,
          note:
            par.spread >= 0
              ? `2 年債息 ${par.y2.toFixed(2)}%，曲線維持正斜率`
              : "收益率曲線倒掛，留意衰退定價風險",
        }
      : MACRO_INDICATORS[1],
    nyFed && nyFed.targetFrom !== null && nyFed.targetTo !== null
      ? {
          seriesId: "EFFR",
          label: "聯邦基金目標區間",
          value: `${nyFed.targetFrom.toFixed(2)}%–${nyFed.targetTo.toFixed(2)}%`,
          delta: nyFed.effrPct !== null ? `EFFR ${nyFed.effrPct.toFixed(2)}%` : "維持目標區間",
          tone: "neutral",
          source: "NY Fed Markets API",
          obsDate: nyFed.obsDate,
          sourceUrl: nyFed.sourceUrl,
          isLiveOfficial: true,
          note:
            nyFed.sofrPct !== null
              ? `官方 SOFR ${nyFed.sofrPct.toFixed(2)}%（${nyFed.sofrDate}）`
              : "官方聯邦基金有效利率（NY Fed）",
        }
      : MACRO_INDICATORS[2],
    cpi
      ? {
          seriesId: "CPILFESL",
          label: "美國核心 CPI 按年",
          value: `${cpi.yoyPct >= 0 ? "+" : ""}${cpi.yoyPct.toFixed(2)}%`,
          delta:
            cpi.momPct !== null
              ? `${cpi.obsDate.slice(5, 7)}月按月 ${cpi.momPct >= 0 ? "+" : ""}${cpi.momPct.toFixed(2)}%`
              : "按月更新",
          tone: cpi.yoyDelta <= 0 ? "positive" : "negative",
          source: "FRED 公有領域 (BLS)",
          obsDate: cpi.yoyObsDate,
          sourceUrl: cpi.sourceUrl,
          isLiveOfficial: true,
          note: cpi.hasGap
            ? `最新指數 ${cpi.obsDate.slice(0, 7)}（按月 ${cpi.momPct !== null ? `${cpi.momPct >= 0 ? "+" : ""}${cpi.momPct.toFixed(2)}%` : "—"}）；因 2025-10 撥款缺口，按年採 ${cpi.yoyObsDate.slice(0, 7)}`
            : `最新按年 YoY（${cpi.yoyObsDate.slice(0, 7)}）`,
        }
      : MACRO_INDICATORS[3],
  ];

  return NextResponse.json(
    {
      ok: true,
      sourceMode: "live" as const,
      syncedAtUtc: now.toISOString(),
      syncedAtHkt: formatHkt(now),
      indicators,
      treasurySummary: par
        ? {
            obsDate: par.obsDate,
            y3m: par.y3m,
            y2: par.y2,
            y10: par.y10,
            y30: par.y30,
            spread10Y2Y: par.spread,
          }
        : null,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
