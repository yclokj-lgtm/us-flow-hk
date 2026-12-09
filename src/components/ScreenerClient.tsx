"use client";

import Link from "next/link";
import { useState } from "react";
import { SNAPSHOT_META, TRACKED_TICKER_LIST, type StockProfile } from "@/data/marketData";

interface ActiveFilters {
  revAccel3Q: boolean;
  roicMin: number | null;
  form4BuyOnly: boolean;
  sectorEtf: string | null;
  netCashOrLowDebt: boolean;
}

const DEFAULT_FILTERS: ActiveFilters = {
  revAccel3Q: true,
  roicMin: 20,
  form4BuyOnly: false,
  sectorEtf: null,
  netCashOrLowDebt: false,
};

export function ScreenerClient() {
  const [prompt, setPrompt] = useState(
    "搵出近 3 季營收加速、ROIC > 20% 嘅美股"
  );
  const [filters, setFilters] = useState<ActiveFilters>(DEFAULT_FILTERS);
  const [results, setResults] = useState<StockProfile[]>(() =>
    applyDeterministicFilter(DEFAULT_FILTERS)
  );
  const [loading, setLoading] = useState(false);

  function applyDeterministicFilter(f: ActiveFilters): StockProfile[] {
    return TRACKED_TICKER_LIST.filter((s) => {
      if (f.revAccel3Q && !s.revAccel3Q) return false;
      if (f.roicMin !== null && s.roicPct < f.roicMin) return false;
      if (f.form4BuyOnly && !s.hasForm4Buy90d) return false;
      if (f.sectorEtf && s.sectorEtf !== f.sectorEtf) return false;
      if (f.netCashOrLowDebt && s.netDebtToEbitda > 1.2) return false;
      return true;
    });
  }

  async function handleCompile() {
    setLoading(true);
    try {
      const res = await fetch("/api/screener", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: prompt }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          filters: ActiveFilters;
          results: StockProfile[];
        };
        setFilters(data.filters);
        setResults(data.results);
      }
    } finally {
      setLoading(false);
    }
  }

  function updateFilter(next: ActiveFilters) {
    setFilters(next);
    setResults(applyDeterministicFilter(next));
  }

  function applyPreset(preset: "accel_roic" | "accel_insider" | "quality_cash" | "tech_leaders" | "all") {
    if (preset === "accel_roic") {
      setPrompt("搵出近 3 季營收加速、ROIC > 20% 嘅美股");
      updateFilter({
        revAccel3Q: true,
        roicMin: 20,
        form4BuyOnly: false,
        sectorEtf: null,
        netCashOrLowDebt: false,
      });
    } else if (preset === "accel_insider") {
      setPrompt("搵出近 3 季營收加速、ROIC > 20%、近月有高管公開增持嘅美股");
      updateFilter({
        revAccel3Q: true,
        roicMin: 20,
        form4BuyOnly: true,
        sectorEtf: null,
        netCashOrLowDebt: false,
      });
    } else if (preset === "quality_cash") {
      setPrompt("搵出 ROIC > 25%、低負債或淨現金嘅高質美股");
      updateFilter({
        revAccel3Q: false,
        roicMin: 25,
        form4BuyOnly: false,
        sectorEtf: null,
        netCashOrLowDebt: true,
      });
    } else if (preset === "tech_leaders") {
      setPrompt("搵出科技板塊 XLK 入面 ROIC > 20% 嘅龍頭股");
      updateFilter({
        revAccel3Q: false,
        roicMin: 20,
        form4BuyOnly: false,
        sectorEtf: "XLK",
        netCashOrLowDebt: false,
      });
    } else {
      setPrompt("顯示全部已收錄美股");
      updateFilter({
        revAccel3Q: false,
        roicMin: null,
        form4BuyOnly: false,
        sectorEtf: null,
        netCashOrLowDebt: false,
      });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">廣東話自然語言 → 可編輯確定性 Filter Chips</h2>
            <p className="panel-sub">
              系統絕唔會叫 AI 憑空噏股票名，而係將你嘅廣東話條件轉譯做透明白名單篩選標籤，再按已同步之 SEC EDGAR 季度數據執行確定性查詢。
            </p>
          </div>
          <span className="badge badge-up mono">
            $0 SEC 快照：{SNAPSHOT_META.syncedAtHkt}
          </span>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
          <input
            id="screener-nl-input"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCompile();
            }}
            placeholder="例如：搵出近 3 季營收加速、ROIC > 20%、科技板塊嘅美股"
            style={{
              flex: "1 1 280px",
              padding: "9px 12px",
              borderRadius: "6px",
              border: "1px solid var(--border-strong)",
              background: "var(--bg-canvas)",
              fontSize: "13px",
              color: "var(--ink-primary)",
            }}
          />
          <button
            id="screener-compile-btn"
            type="button"
            onClick={handleCompile}
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? "編譯中..." : "轉成篩選條件"}
          </button>
        </div>

        <div className="chip-row" style={{ marginBottom: "14px" }}>
          <span className="text-muted" style={{ fontSize: "12px" }}>
            預設模板：
          </span>
          <button type="button" onClick={() => applyPreset("accel_roic")} className="btn btn-secondary btn-sm">
            近 3 季營收加速 ＋ 高 ROIC
          </button>
          <button type="button" onClick={() => applyPreset("quality_cash")} className="btn btn-secondary btn-sm">
            高 ROIC ＋ 低負債
          </button>
          <button type="button" onClick={() => applyPreset("tech_leaders")} className="btn btn-secondary btn-sm">
            科技板塊 XLK 核心
          </button>
          <button type="button" onClick={() => applyPreset("accel_insider")} className="btn btn-secondary btn-sm">
            營收加速 ＋ Form 4 買入 (P)
          </button>
          <button type="button" onClick={() => applyPreset("all")} className="btn btn-secondary btn-sm">
            查看全部樣本
          </button>
        </div>

        {/* Active Editable Filter Chips */}
        <div
          className="subtle-box chip-row"
          style={{ minHeight: "46px" }}
          aria-label="已啟用篩選條件"
        >
          <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-secondary)" }}>
            生效中確定性條件：
          </span>

          {filters.revAccel3Q && (
            <span className="filter-chip mono">
              近3季營收加速 = TRUE
              <button
                type="button"
                aria-label="移除營收加速條件"
                onClick={() => updateFilter({ ...filters, revAccel3Q: false })}
              >
                ×
              </button>
            </span>
          )}

          {filters.roicMin !== null && (
            <span className="filter-chip mono">
              ROIC ≥ {filters.roicMin}%
              <button
                type="button"
                aria-label="移除 ROIC 條件"
                onClick={() => updateFilter({ ...filters, roicMin: null })}
              >
                ×
              </button>
            </span>
          )}

          {filters.form4BuyOnly && (
            <span className="filter-chip mono">
              Form 4 公開買入(P) = TRUE
              <button
                type="button"
                aria-label="移除 Form 4 條件"
                onClick={() => updateFilter({ ...filters, form4BuyOnly: false })}
              >
                ×
              </button>
            </span>
          )}

          {filters.sectorEtf && (
            <span className="filter-chip mono">
              板塊 = {filters.sectorEtf}
              <button
                type="button"
                aria-label="移除板塊條件"
                onClick={() => updateFilter({ ...filters, sectorEtf: null })}
              >
                ×
              </button>
            </span>
          )}

          {filters.netCashOrLowDebt && (
            <span className="filter-chip mono">
              淨負債/EBITDA ≤ 1.2x
              <button
                type="button"
                aria-label="移除低負債條件"
                onClick={() => updateFilter({ ...filters, netCashOrLowDebt: false })}
              >
                ×
              </button>
            </span>
          )}

          {!filters.revAccel3Q &&
            filters.roicMin === null &&
            !filters.form4BuyOnly &&
            !filters.sectorEtf &&
            !filters.netCashOrLowDebt && (
              <span className="text-muted" style={{ fontSize: "12px" }}>
                無限制（顯示全部已收錄標的）
              </span>
            )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">符合條件名單（共 {results.length} 隻）</h2>
            <p className="panel-sub">
              營收 YoY、近 3 季加速與 Form 4 申報直接同步自 $0 SEC EDGAR（{SNAPSHOT_META.syncedAtHkt}）；ROIC、淨負債/EBITDA 與技術階段標示為模型參考／Phase 2 預覽。
            </p>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="subtle-box" style={{ textAlign: "center", padding: "28px" }}>
            <p style={{ margin: "0 0 10px" }}>
              目前同步嘅 SEC 官方樣本中暫無完全符合所有條件嘅標的（例如最近 Form 4 未見公開買入代碼 P），試下按上方條件標籤「×」放寬其中一項。
            </p>
            <button type="button" onClick={() => applyPreset("all")} className="btn btn-secondary btn-sm">
              重置並顯示全部
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>代號</th>
                  <th>板塊</th>
                  <th>最新季營收 YoY ($0 SEC)</th>
                  <th>TTM FCF ($0 SEC)</th>
                  <th>ROIC (參考)</th>
                  <th>SEC Form 4 最新申報</th>
                  <th>技術階段 (P2 預覽)</th>
                  <th style={{ textAlign: "right" }}>體檢頁</th>
                </tr>
              </thead>
              <tbody>
                {results.map((s) => (
                  <tr key={s.ticker}>
                    <td>
                      <Link href={`/stock/${s.ticker}`} className="text-link mono">
                        {s.ticker}
                      </Link>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{s.nameZh}</div>
                    </td>
                    <td>
                      {s.sectorZh} <span className="mono text-muted">({s.sectorEtf})</span>
                    </td>
                    <td
                      className={`mono ${s.revYoYCurrent >= 0 ? "text-up" : "text-down"}`}
                      style={{ fontWeight: 600 }}
                    >
                      {s.revYoYCurrent >= 0 ? "+" : ""}
                      {s.revYoYCurrent.toFixed(1)}% {s.revAccel3Q ? "↗" : ""}
                    </td>
                    <td className="mono">${s.ttmFcfB.toFixed(2)}B</td>
                    <td className="mono">{s.roicPct.toFixed(1)}%</td>
                    <td style={{ fontSize: "12px" }}>{s.form4Summary}</td>
                    <td className="text-muted" style={{ fontSize: "12px" }}>
                      {s.stageP2Label}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/stock/${s.ticker}`} className="btn btn-secondary btn-sm">
                        30 秒體檢 →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
