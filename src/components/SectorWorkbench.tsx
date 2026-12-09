"use client";

import Link from "next/link";
import { useState } from "react";
import { SECTOR_ROTATION_NODES } from "@/data/marketData";
import { TradingViewEmbed } from "@/components/TradingViewEmbed";

export function SectorWorkbench() {
  const [mode, setMode] = useState<"heatmap" | "quadrant">("heatmap");
  const [selectedEtf, setSelectedEtf] = useState<string>("XLK");

  const activeSector =
    SECTOR_ROTATION_NODES.find((s) => s.etf === selectedEtf) ??
    SECTOR_ROTATION_NODES[0];

  return (
    <section className="panel" aria-labelledby="sector-workbench-title">
      <div className="panel-header">
        <div>
          <h2 id="sector-workbench-title" className="panel-title">
            {mode === "heatmap"
              ? "美股板塊市值熱力圖（標普 500 即時資金分佈）"
              : "板塊資金輪動象限（Sector Rotation Quadrant · Phase 2 預覽）"}
          </h2>
          <p className="panel-sub">
            {mode === "heatmap"
              ? "Phase 1 採用官方 TradingView Embedded Heatmap（$0 數據成本），一眼睇清今日升跌板塊與權重股。"
              : "採用開源相對強弱及動能公式自繪 8 週軌跡（避開 RRG® 註冊商標），Phase 2 接入 Tiingo EOD 後自動實時驅動。"}
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="板塊視圖切換">
          <button
            id="btn-sector-heatmap"
            type="button"
            role="tab"
            aria-selected={mode === "heatmap"}
            onClick={() => setMode("heatmap")}
            className={`seg-btn ${mode === "heatmap" ? "active" : ""}`}
          >
            市值熱力圖 (Phase 1)
          </button>
          <button
            id="btn-sector-quadrant"
            type="button"
            role="tab"
            aria-selected={mode === "quadrant"}
            onClick={() => setMode("quadrant")}
            className={`seg-btn ${mode === "quadrant" ? "active" : ""}`}
          >
            板塊輪動象限 (Phase 2 預覽)
          </button>
        </div>
      </div>

      {mode === "heatmap" ? (
        <TradingViewEmbed variant="heatmap" height={420} />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: "16px",
          }}
        >
          <div className="two-col-grid" style={{ alignItems: "start" }}>
            <div className="table-wrap">
              <svg
                viewBox="0 0 460 300"
                role="img"
                aria-label="11 大 GICS 板塊資金輪動象限圖"
                style={{
                  width: "100%",
                  height: "auto",
                  background: "var(--bg-canvas)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "8px",
                }}
              >
                <rect x="230" y="14" width="216" height="136" fill="#0e7550" fillOpacity="0.06" />
                <rect x="230" y="150" width="216" height="136" fill="#a16207" fillOpacity="0.06" />
                <rect x="14" y="150" width="216" height="136" fill="#b83227" fillOpacity="0.05" />
                <rect x="14" y="14" width="216" height="136" fill="#1a365d" fillOpacity="0.05" />

                <line x1="230" y1="14" x2="230" y2="286" stroke="#cdc7b9" strokeWidth="1.2" strokeDasharray="4 4" />
                <line x1="14" y1="150" x2="446" y2="150" stroke="#cdc7b9" strokeWidth="1.2" strokeDasharray="4 4" />

                <text x="436" y="34" textAnchor="end" fontSize="12" fontWeight="700" fill="#0e7550">
                  Leading 領先
                </text>
                <text x="436" y="274" textAnchor="end" fontSize="12" fontWeight="700" fill="#a16207">
                  Weakening 轉弱
                </text>
                <text x="24" y="274" textAnchor="start" fontSize="12" fontWeight="700" fill="#b83227">
                  Lagging 落後
                </text>
                <text x="24" y="34" textAnchor="start" fontSize="12" fontWeight="700" fill="#1a365d">
                  Improving 轉強
                </text>
                <text x="230" y="296" textAnchor="middle" fontSize="12" fill="#667080">
                  相對強弱（相對 SPY）→
                </text>

                {SECTOR_ROTATION_NODES.map((node) => {
                  const d = node.trail
                    .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt[0]} ${pt[1]}`)
                    .join(" ");
                  const head = node.trail[node.trail.length - 1];
                  const isSelected = node.etf === selectedEtf;
                  return (
                    <g
                      key={node.etf}
                      onClick={() => setSelectedEtf(node.etf)}
                      style={{ cursor: "pointer" }}
                    >
                      <path
                        d={d}
                        fill="none"
                        stroke={node.colorToken}
                        strokeWidth={isSelected ? 2.8 : 1.8}
                        strokeOpacity={isSelected ? 1 : 0.72}
                      />
                      {node.trail.map((pt, idx) => (
                        <circle
                          key={`${node.etf}-${idx}`}
                          cx={pt[0]}
                          cy={pt[1]}
                          r={idx === node.trail.length - 1 ? (isSelected ? 7 : 5.5) : 2.5}
                          fill={node.colorToken}
                        />
                      ))}
                      <text
                        x={head[0] + 10}
                        y={head[1] + 4}
                        fontSize="12"
                        fontWeight={isSelected ? "700" : "600"}
                        fill="#141923"
                      >
                        {node.etf}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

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
                  <strong className="mono" style={{ fontSize: "16px" }}>
                    {activeSector.etf} · {activeSector.nameZh}
                  </strong>
                  <span className="badge badge-navy">{activeSector.quadrant}</span>
                </div>
                <div className="kv-list">
                  <div className="kv-row">
                    <span className="text-muted">相對強弱（RS-Ratio）</span>
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {activeSector.rsRatio.toFixed(1)}
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="text-muted">相對動能（RS-Momentum）</span>
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {activeSector.rsMomentum.toFixed(1)}
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="text-muted">焦點成分股</span>
                    <span style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {activeSector.leaders.map((t) => (
                        <Link key={t} href={`/stock/${t}`} className="text-link mono">
                          {t}
                        </Link>
                      ))}
                    </span>
                  </div>
                </div>
              </div>

              <div className="subtle-box">
                <div style={{ fontWeight: 700, marginBottom: "8px", fontSize: "13px" }}>
                  進攻／防守風格比率（Phase 2 Tiingo EOD 示範）
                </div>
                <div className="kv-list">
                  <div className="kv-row">
                    <span>科技 / 公用（XLK ÷ XLU）</span>
                    <span className="mono text-up" style={{ fontWeight: 600 }}>
                      +2.4% 進攻佔優
                    </span>
                  </div>
                  <div className="kv-row">
                    <span>高收益債 / 投資級債（HYG ÷ LQD）</span>
                    <span className="mono text-up" style={{ fontWeight: 600 }}>
                      信用利差平穩
                    </span>
                  </div>
                </div>
                <p className="panel-sub" style={{ marginTop: "8px" }}>
                  合規設計：使用合法 ETF 比率 HYG/LQD 反映信用風險偏好，避免非法再分發第三方版權指數。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
