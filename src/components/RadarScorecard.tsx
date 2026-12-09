"use client";

import { useState } from "react";
import type { StockProfile } from "@/data/marketData";

interface RadarScorecardProps {
  stock: StockProfile;
}

export function RadarScorecard({ stock }: RadarScorecardProps) {
  // Phase 1 default: 6-axis skeleton kept, 3 free SEC/FINRA/calendar axes active, 3 OHLCV axes marked Phase 2
  const [previewPhase2, setPreviewPhase2] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number>(2); // Default to Fundamental (active in Phase 1)

  const cx = 130;
  const cy = 122;
  const radius = 74;

  const activeAxis = stock.axes[selectedIdx];
  const isLocked = !previewPhase2 && activeAxis.phase2Only;

  function pointFor(index: number, ratio: number): [number, number] {
    const angle = (Math.PI * 2 * index) / 6 - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  }

  function polyString(values: number[]): string {
    return values
      .map((val, i) => {
        const [x, y] = pointFor(i, val);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }

  const stockPoly = polyString(
    stock.axes.map((ax) => (!previewPhase2 && ax.phase2Only ? 0.22 : ax.score / 100))
  );
  const medianPoly = polyString(
    stock.axes.map((ax) => (!previewPhase2 && ax.phase2Only ? 0.22 : ax.sectorMedian / 100))
  );

  const totalAbs =
    Math.abs(stock.wiimSplit.marketBeta) +
    Math.abs(stock.wiimSplit.sectorMove) +
    Math.abs(stock.wiimSplit.stockAlpha) || 1;

  return (
    <section className="panel" aria-labelledby="scorecard-30s-title">
      <div className="panel-header">
        <div>
          <h2 id="scorecard-30s-title" className="panel-title">
            L2 · 30 秒量化總覽卡（透明 6 軸骨架 · 拒絕黑盒 AI 分數）
          </h2>
          <p className="panel-sub">
            點擊雷達圖任何一軸即可展開確定性公式與官方來源；Phase 1 先啟用 3 條 $0 免費合法軸，Phase 2 無縫點亮全部 6 軸。
          </p>
        </div>

        <div className="segmented" role="group" aria-label="雷達階段切換">
          <button
            id="btn-radar-p1"
            type="button"
            onClick={() => setPreviewPhase2(false)}
            className={`seg-btn ${!previewPhase2 ? "active" : ""}`}
          >
            Phase 1 ($0 數據 3/6 軸)
          </button>
          <button
            id="btn-radar-p2"
            type="button"
            onClick={() => setPreviewPhase2(true)}
            className={`seg-btn ${previewPhase2 ? "active" : ""}`}
          >
            Phase 2 預覽 (完整 6/6 軸)
          </button>
        </div>
      </div>

      <div className="radar-layout">
        {/* Left: 6-Axis Radar + Clickable Formula Breakdown */}
        <div className="radar-inner">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <svg
              viewBox="0 0 260 245"
              role="img"
              aria-label={`${stock.ticker} 6 維量化雷達圖`}
              style={{ width: "100%", maxWidth: "260px", height: "auto" }}
            >
              {[0.33, 0.66, 1].map((scale) => (
                <polygon
                  key={scale}
                  points={polyString([scale, scale, scale, scale, scale, scale])}
                  fill="none"
                  stroke="#e2ded4"
                  strokeWidth="1"
                />
              ))}

              {stock.axes.map((ax, i) => {
                const [x2, y2] = pointFor(i, 1);
                const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
                const lx = cx + Math.cos(angle) * (radius + 25);
                const ly = cy + Math.sin(angle) * (radius + 19) + 4;
                const locked = !previewPhase2 && ax.phase2Only;
                return (
                  <g key={ax.key} onClick={() => setSelectedIdx(i)} style={{ cursor: "pointer" }}>
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#e2ded4" strokeWidth="1" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight={i === selectedIdx ? "700" : "500"}
                      fill={locked ? "#8e96a3" : "#141923"}
                    >
                      {ax.label}
                    </text>
                  </g>
                );
              })}

              <polygon
                points={medianPoly}
                fill="none"
                stroke="#667080"
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
              <polygon
                points={stockPoly}
                fill="#1a365d"
                fillOpacity="0.16"
                stroke="#1a365d"
                strokeWidth="2.2"
              />

              {stock.axes.map((ax, i) => {
                const locked = !previewPhase2 && ax.phase2Only;
                const [px, py] = pointFor(i, locked ? 0.22 : ax.score / 100);
                return (
                  <circle
                    key={`dot-${ax.key}`}
                    cx={px}
                    cy={py}
                    r={i === selectedIdx ? 6 : 4}
                    fill={locked ? "#94a3b8" : "#1a365d"}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedIdx(i)}
                  />
                );
              })}
            </svg>

            <div
              style={{
                display: "flex",
                gap: "14px",
                fontSize: "12px",
                color: "var(--ink-muted)",
                marginTop: "4px",
              }}
            >
              <span>━━ {stock.ticker}</span>
              <span>╌╌ {stock.sectorZh}中位數</span>
            </div>
          </div>

          <div>
            <div className="axis-grid">
              {stock.axes.map((ax, i) => {
                const locked = !previewPhase2 && ax.phase2Only;
                return (
                  <button
                    key={ax.key}
                    id={`axis-btn-${ax.key}`}
                    type="button"
                    onClick={() => setSelectedIdx(i)}
                    className={`axis-btn ${i === selectedIdx ? "selected" : ""} ${
                      locked ? "locked" : ""
                    }`}
                  >
                    <span>{ax.label}</span>
                    <span className="mono">{locked ? "P2" : ax.grade}</span>
                  </button>
                );
              })}
            </div>

            <div className="subtle-box">
              {isLocked ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong>{activeAxis.label}</strong>
                    <span className="badge badge-warn">Phase 2 解鎖</span>
                  </div>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--ink-secondary)" }}>
                    此維度需要商用 OHLCV 歷史價格計算（{activeAxis.source}）。Phase 1 嚴守 $0 免費合法數據，絕不非法爬蟲；升級 Tiingo 後自動點亮此軸。
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewPhase2(true)}
                    className="btn btn-secondary btn-sm"
                    style={{ alignSelf: "flex-start" }}
                  >
                    預覽 Phase 2 公式明細 →
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <strong>
                      {activeAxis.label} · 等級 {activeAxis.grade}（{activeAxis.score}/100）
                    </strong>
                    <span className="mono text-up" style={{ fontSize: "12px", fontWeight: 600 }}>
                      90日：{activeAxis.trend90d}
                    </span>
                  </div>
                  <div className="mono text-muted" style={{ fontSize: "11px" }}>
                    數據來源：{activeAxis.source}
                  </div>
                  <ul
                    style={{
                      margin: "4px 0 0",
                      paddingLeft: "18px",
                      fontSize: "13px",
                      color: "var(--ink-secondary)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    {activeAxis.formulaLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: WIIM Return Split + Bull vs Bear with Invalidation Triggers */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="subtle-box">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <strong style={{ fontSize: "13px" }}>「點解今日郁？」WIIM 回報拆解</strong>
              <span className="badge badge-neutral">
                {previewPhase2 ? "Phase 2 預覽（模型示範）" : "Phase 1 · SEC 公告線索"}
              </span>
            </div>

            {previewPhase2 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div className="bar-track" aria-label="回報拆解比例條">
                  <div
                    style={{
                      width: `${(Math.abs(stock.wiimSplit.marketBeta) / totalAbs) * 100}%`,
                      background: "var(--chart-slate)",
                    }}
                  />
                  <div
                    style={{
                      width: `${(Math.abs(stock.wiimSplit.sectorMove) / totalAbs) * 100}%`,
                      background: "var(--chart-teal)",
                    }}
                  />
                  <div
                    style={{
                      width: `${(Math.abs(stock.wiimSplit.stockAlpha) / totalAbs) * 100}%`,
                      background: "var(--signal-up)",
                    }}
                  />
                </div>
                <div
                  className="mono"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "12px",
                    flexWrap: "wrap",
                    gap: "6px",
                  }}
                >
                  <span>大市 Beta +{stock.wiimSplit.marketBeta}%</span>
                  <span>板塊 +{stock.wiimSplit.sectorMove}%</span>
                  <span className="text-up" style={{ fontWeight: 700 }}>
                    個股 Alpha +{stock.wiimSplit.stockAlpha}%
                  </span>
                </div>
                <div style={{ fontSize: "12px", color: "var(--ink-secondary)" }}>
                  驅動因素：{stock.wiimSplit.driverZh} ·{" "}
                  <a
                    href={stock.wiimSplit.secUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    SEC 原文 ↗
                  </a>
                </div>
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: "12px", color: "var(--ink-secondary)" }}>
                最新驅動：{stock.wiimSplit.driverZh} ·{" "}
                <a
                  href={stock.wiimSplit.secUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  SEC 公告原文 ↗
                </a>
                （升級 Phase 2 後自動拆分 Beta／板塊／Alpha 百分比）。
              </p>
            )}
          </div>

          <div className="subtle-box">
            <strong className="text-up" style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>
              多頭結構依據（客觀數據）
            </strong>
            <ul
              style={{
                margin: 0,
                paddingLeft: "18px",
                fontSize: "12.5px",
                color: "var(--ink-secondary)",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              {stock.bullPoints.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <div
              style={{
                marginTop: "8px",
                paddingTop: "8px",
                borderTop: "1px solid var(--border-hairline)",
                fontSize: "12px",
                color: "var(--ink-muted)",
              }}
            >
              <strong style={{ color: "var(--ink-primary)" }}>論點失效條件：</strong>
              {stock.bullInvalidation}
            </div>
          </div>

          <div className="subtle-box">
            <strong className="text-down" style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>
              風險與逆風依據（客觀數據）
            </strong>
            <ul
              style={{
                margin: 0,
                paddingLeft: "18px",
                fontSize: "12.5px",
                color: "var(--ink-secondary)",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              {stock.bearPoints.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <div
              style={{
                marginTop: "8px",
                paddingTop: "8px",
                borderTop: "1px solid var(--border-hairline)",
                fontSize: "12px",
                color: "var(--ink-muted)",
              }}
            >
              <strong style={{ color: "var(--ink-primary)" }}>風險緩解觀察點：</strong>
              {stock.bearMitigation}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
