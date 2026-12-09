"use client";

import Link from "next/link";
import { useState } from "react";
import type { StockProfile } from "@/data/marketData";
import { RadarScorecard } from "@/components/RadarScorecard";
import { ReverseDcfWidget } from "@/components/ReverseDcfWidget";
import { TradingViewEmbed } from "@/components/TradingViewEmbed";

interface StockDetailTabsProps {
  stock: StockProfile;
}

export function StockDetailTabs({ stock }: StockDetailTabsProps) {
  const [hkTaxMode, setHkTaxMode] = useState(false);
  const [activeTab, setActiveTab] = useState<"chart" | "dcf" | "smart">("chart");

  const netHkDivYield = (stock.divYieldPct * 0.7).toFixed(2);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* L1 5-Second Header */}
      <section className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap" }}>
              <h1 className="page-h1 mono" style={{ margin: 0 }}>
                {stock.ticker}
              </h1>
              <span style={{ fontSize: "16px", fontWeight: 600 }}>
                {stock.name}（{stock.nameZh}）
              </span>
              <span className="badge badge-neutral">
                {stock.sectorZh} · {stock.sectorEtf}
              </span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
              <span className="badge badge-up mono">
                $0 SEC 已同步：{stock.secEntityName}（CIK {stock.cik}）
              </span>
              <span className="badge badge-neutral">
                Phase 2 板塊象限參考（{stock.sectorEtf}）：{stock.sectorQuadrant}
              </span>
              <span className="badge badge-neutral">
                Phase 2 技術預覽：{stock.stageP2Label}
              </span>
            </div>

            {hkTaxMode && (
              <div
                className="subtle-box"
                style={{
                  marginTop: "4px",
                  fontSize: "12.5px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <span>
                  <strong>香港／非美稅務居民視角：</strong>名義股息率參考{" "}
                  <span className="mono">{stock.divYieldPct.toFixed(2)}%</span> → 扣 30% 預扣稅後實收約{" "}
                  <strong className="mono text-warn">{netHkDivYield}%</strong>；美國上市正股屬美國遺產稅應稅資產（免稅額 US$60,000）。
                </span>
                <Link href="/tools/hk-tax" className="text-link">
                  開啓 30% 稅 &amp; UCITS 試算 →
                </Link>
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
            <div style={{ textAlign: "right" }}>
              <div className="mono" style={{ fontSize: "20px", fontWeight: 700 }}>
                ${stock.refPrice.toFixed(2)}{" "}
                <span className="badge badge-neutral" style={{ fontSize: "11px", verticalAlign: "middle" }}>
                  模型參考
                </span>
              </div>
              <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                示範參考價（非即時）· 實時報價見下方 TradingView
              </div>
            </div>

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "7px 12px",
                borderRadius: "6px",
                border: "1px solid var(--border-strong)",
                background: hkTaxMode ? "var(--signal-warn-soft)" : "var(--bg-canvas)",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <input
                id="stock-hk-tax-toggle"
                type="checkbox"
                checked={hkTaxMode}
                onChange={(e) => setHkTaxMode(e.target.checked)}
                style={{ accentColor: "var(--accent-navy)" }}
              />
              <span>香港 30% 稅視角</span>
            </label>
          </div>
        </div>
      </section>

      {/* L2: 30-Second Overview Card (6-Axis Skeleton Preserved) */}
      <RadarScorecard stock={stock} />

      {/* L3: Deep Dive Tabbed Research */}
      <section className="panel" aria-label="L3 深度研究分頁">
        <div className="tab-bar" role="tablist">
          <button
            id="tab-stock-chart"
            type="button"
            role="tab"
            aria-selected={activeTab === "chart"}
            onClick={() => setActiveTab("chart")}
            className={`btn btn-sm ${activeTab === "chart" ? "btn-primary" : "btn-secondary"}`}
          >
            1. 互動 K 線圖（TradingView $0）
          </button>
          <button
            id="tab-stock-dcf"
            type="button"
            role="tab"
            aria-selected={activeTab === "dcf"}
            onClick={() => setActiveTab("dcf")}
            className={`btn btn-sm ${activeTab === "dcf" ? "btn-primary" : "btn-secondary"}`}
          >
            2. SEC 官方財報 &amp; 反推 DCF（$0 已同步）
          </button>
          <button
            id="tab-stock-smart"
            type="button"
            role="tab"
            aria-selected={activeTab === "smart"}
            onClick={() => setActiveTab("smart")}
            className={`btn btn-sm ${activeTab === "smart" ? "btn-primary" : "btn-secondary"}`}
          >
            3. SEC 官方文件、Form 4 與參考指標
          </button>
        </div>

        {activeTab === "chart" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <TradingViewEmbed variant="chart" symbol={stock.ticker} height={460} />
            <p className="panel-sub">
              Phase 1 採用官方 TradingView Embedded Widget（零交易所牌照風險）；Phase 2 升級 Tiingo OHLCV 後將切換為 TradingView Lightweight Charts v5，自動疊加 Minervini 均線、籌碼峰（VPVR）與 8-K 業績圖釘。
            </p>
          </div>
        )}

        {activeTab === "dcf" && <ReverseDcfWidget stock={stock} />}

        {activeTab === "smart" && (
          <div className="two-col-grid">
            {/* Left: Real Synced SEC EDGAR Official Filings + Phase 2 Diff Preview */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "15px" }}>SEC EDGAR 最新官方申報檔案</strong>
                  <span className="badge badge-up">$0 SEC EDGAR 已同步</span>
                </div>
                <div className="mono text-muted" style={{ fontSize: "11.5px" }}>
                  實體：{stock.secEntityName}（CIK {stock.cik}）· 同步：{stock.secSyncedAtHkt}
                </div>
                <div className="kv-list">
                  {stock.latestFilings.map((f) => (
                    <div key={`${f.form}-${f.accessionNumber}`} className="kv-row">
                      <span className="mono" style={{ fontSize: "12.5px" }}>
                        <strong>{f.form}</strong> · 申報 {f.filingDate}
                        {f.reportDate ? `（期末 ${f.reportDate}）` : ""}
                      </span>
                      <a
                        href={f.secUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link mono"
                        style={{ fontSize: "12px" }}
                      >
                        SEC 原文 ↗
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <strong style={{ fontSize: "14px" }}>10-Q / 10-K 條文紅旗 Diff 掃描</strong>
                  <span className="badge badge-neutral">Phase 2 自動化預覽</span>
                </div>
                <div className="mono text-muted" style={{ fontSize: "11.5px" }}>
                  最新文件：{stock.redFlagDiff.filing} · 申報日：{stock.redFlagDiff.date}
                </div>
                <div style={{ fontWeight: 700, fontSize: "13.5px" }}>{stock.redFlagDiff.headline}</div>
                <p style={{ margin: 0, fontSize: "12.5px", color: "var(--ink-secondary)" }}>
                  {stock.redFlagDiff.detail}
                </p>
                <a
                  href={stock.redFlagDiff.secUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                  style={{ fontSize: "12.5px" }}
                >
                  直接開啓最新官方 SEC 10-Q/10-K 原文 ↗
                </a>
              </div>
            </div>

            {/* Right: Real Synced SEC Form 4 XML + Explicitly Labeled Reference FINRA/13F */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "15px" }}>SEC Form 4 高管交易明細（XML 解析）</strong>
                  <span className="badge badge-up">$0 SEC Form 4 已同步</span>
                </div>
                <div style={{ fontSize: "12.5px", color: "var(--ink-secondary)" }}>
                  {stock.form4Summary}
                </div>
                {stock.recentForm4.length > 0 ? (
                  <div className="kv-list">
                    {stock.recentForm4.map((f4) => (
                      <div key={`${f4.filingDate}-${f4.insider}-${f4.shares}`} className="kv-row" style={{ alignItems: "flex-start" }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "12.5px" }}>
                            {f4.insider} <span className="text-muted">({f4.role})</span>
                          </div>
                          <div className="mono text-muted" style={{ fontSize: "11.5px" }}>
                            {f4.filingDate} · {f4.transactionLabelZh}
                            {f4.is10b51 ? " · 10b5-1" : ""} · {f4.shares.toLocaleString()} 股
                            {f4.valueUsd > 0 ? ` · US$${f4.valueUsd.toLocaleString()}` : ""}
                          </div>
                        </div>
                        <a
                          href={f4.secUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-link mono"
                          style={{ fontSize: "12px", whiteSpace: "nowrap" }}
                        >
                          原文 ↗
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-muted" style={{ fontSize: "12.5px" }}>
                    暫未解析到最近 Form 4 XML 紀錄。
                  </div>
                )}
              </div>

              <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "14px" }}>淡倉與機構持倉（非即時參考）</strong>
                  <span className="badge badge-neutral">模型參考 / Phase 2 擴展</span>
                </div>
                <div className="kv-list">
                  <div className="kv-row">
                    <span>FINRA 淡倉比率（{stock.finraLagNote}）</span>
                    <strong className="mono">{stock.finraShortPct.toFixed(2)}%</strong>
                  </div>
                  <div className="kv-row">
                    <span>SEC 13F 機構持倉（示範參考 · 季度 45 日滯後）</span>
                    <strong className="mono">
                      {stock.inst13fPct.toFixed(1)}% ({stock.inst13fDelta})
                    </strong>
                  </div>
                  <div className="kv-row">
                    <span className="text-muted">期權 Call / Put Wall &amp; Gamma Flip</span>
                    <span className="badge badge-neutral">Phase 3 OPRA Pro</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
