"use client";

import { useState } from "react";
import type { LiquidityFootnote, MacroIndicator } from "@/data/marketData";

interface LiveMacroStripProps {
  initialIndicators: MacroIndicator[];
  initialSyncedAtHkt: string;
  liquidityFootnotes: LiquidityFootnote[];
}

interface LiveMacroApiResponse {
  ok: boolean;
  sourceMode: "live" | "snapshot-fallback";
  syncedAtUtc: string;
  syncedAtHkt: string;
  indicators: MacroIndicator[];
}

export function LiveMacroStrip({
  initialIndicators,
  initialSyncedAtHkt,
  liquidityFootnotes,
}: LiveMacroStripProps) {
  const [indicators, setIndicators] = useState<MacroIndicator[]>(initialIndicators);
  const [syncedAtHkt, setSyncedAtHkt] = useState<string>(initialSyncedAtHkt);
  const [sourceMode, setSourceMode] = useState<"snapshot" | "live" | "snapshot-fallback">("snapshot");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLiveRefresh() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/live-macro", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as LiveMacroApiResponse;
      if (data.ok && Array.isArray(data.indicators) && data.indicators.length > 0) {
        setIndicators(data.indicators);
        setSyncedAtHkt(data.syncedAtHkt);
        setSourceMode(data.sourceMode);
      }
    } catch {
      setErrorMsg("即時連線暫時逾時，已保留最新已同步官方快照。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="美國宏觀氣候指標" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          flexWrap: "wrap",
          fontSize: "12px",
          color: "var(--ink-muted)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span className="badge badge-up">$0 官方數據已同步</span>
          <span className="mono">
            {sourceMode === "live" ? "即時官方回應" : "官方快照"} · {syncedAtHkt}
          </span>
          {errorMsg && <span className="text-warn">{errorMsg}</span>}
        </div>
        <button
          id="btn-refresh-live-macro"
          type="button"
          onClick={handleLiveRefresh}
          disabled={loading}
          className="btn btn-secondary btn-sm"
        >
          {loading ? "正連線美國官方來源..." : "即時重抓官方數據"}
        </button>
      </div>

      <div className="macro-grid">
        {indicators.map((item) => (
          <article key={item.seriesId} className="macro-card">
            <div className="macro-top">
              <span>{item.label}</span>
              {item.sourceUrl ? (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mono text-link"
                  style={{ fontSize: "11px" }}
                >
                  {item.source} ↗
                </a>
              ) : (
                <span className="mono">{item.source}</span>
              )}
            </div>
            <div className="macro-val-row">
              <span className="macro-val mono">{item.value}</span>
              <span
                className={`badge mono ${
                  item.tone === "positive"
                    ? "badge-up"
                    : item.tone === "negative"
                    ? "badge-down"
                    : "badge-neutral"
                }`}
              >
                {item.delta}
              </span>
            </div>
            <div className="macro-note">
              <span className="mono">{item.seriesId}</span> ·{" "}
              <span className="mono">觀測 {item.obsDate}</span> · {item.note}
            </div>
          </article>
        ))}
      </div>

      {liquidityFootnotes.length > 0 && (
        <div
          className="subtle-box"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 20px",
            alignItems: "center",
            fontSize: "12px",
            padding: "10px 14px",
          }}
        >
          <span style={{ fontWeight: 700, color: "var(--accent-navy)" }}>
            財政與流動性官方補充（$0）：
          </span>
          {liquidityFootnotes.map((f) => (
            <span key={f.label} style={{ color: "var(--ink-secondary)" }}>
              {f.label}{" "}
              <strong className="mono" style={{ color: "var(--ink-primary)" }}>
                {f.value}
              </strong>{" "}
              <span className="mono text-muted" style={{ fontSize: "11px" }}>
                ({f.obsDate})
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
