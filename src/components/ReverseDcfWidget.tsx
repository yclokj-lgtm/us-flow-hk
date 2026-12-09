"use client";

import { useMemo, useState } from "react";
import type { StockProfile } from "@/data/marketData";

interface ReverseDcfWidgetProps {
  stock: StockProfile;
}

export function ReverseDcfWidget({ stock }: ReverseDcfWidgetProps) {
  const [price, setPrice] = useState<number>(stock.refPrice);
  const [waccPct, setWaccPct] = useState<number>(9.5);
  const [terminalPct, setTerminalPct] = useState<number>(3.5);

  const impliedCagrPct = useMemo(() => {
    if (stock.ttmFcfPerShare <= 0) return null;
    const r = waccPct / 100;
    const gTerm = Math.min(terminalPct / 100, r - 0.015);
    let lo = -0.15;
    let hi = 0.75;

    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      let pv = 0;
      let fcf = stock.ttmFcfPerShare;
      for (let y = 1; y <= 5; y++) {
        fcf *= 1 + mid;
        pv += fcf / Math.pow(1 + r, y);
      }
      const terminalValue = (fcf * (1 + gTerm)) / (r - gTerm);
      pv += terminalValue / Math.pow(1 + r, 5);
      if (pv < price) lo = mid;
      else hi = mid;
    }
    return ((lo + hi) / 2) * 100;
  }, [price, waccPct, terminalPct, stock.ttmFcfPerShare]);

  const minSlider = Math.max(10, Math.round(stock.refPrice * 0.4));
  const maxSlider = Math.round(stock.refPrice * 2.2);

  const hasNullGrossMargin = stock.quarterlyFacts.some((q) => q.grossMargin === null);
  const latestReport = stock.latestFilings.find((f) => f.form === "10-Q" || f.form === "10-K");

  return (
    <div className="two-col-grid">
      {/* Reverse-DCF Calculator */}
      <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "15px" }}>互動式反推 DCF（Reverse-DCF）</strong>
          <span className="badge badge-up">$0 SEC EDGAR FCF 已同步</span>
        </div>
        <p style={{ margin: 0, fontSize: "12.5px", color: "var(--ink-muted)" }}>
          唔估「目標價」，直接以你輸入之模擬股價（預設為模型參考價）對比 SEC 官方 TTM 自由現金流（
          <span className="mono">
            ${stock.ttmFcfB.toFixed(2)}B ÷ {stock.sharesOutstandingB?.toFixed(3) ?? "—"}B 股 = ${stock.ttmFcfPerShare.toFixed(2)}/股
          </span>
          ），反推未來 5 年隱含複合增速。
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <label style={{ fontSize: "13px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
              <span>模擬股價（可拖動對應 TradingView 實時現價）</span>
              <strong className="mono">${price.toFixed(2)}</strong>
            </div>
            <input
              id="dcf-price-slider"
              type="range"
              min={minSlider}
              max={maxSlider}
              step={1}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="range-slider"
            />
          </label>

          <label style={{ fontSize: "13px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
              <span>折現率 WACC（要求年化回報）</span>
              <strong className="mono">{waccPct.toFixed(1)}%</strong>
            </div>
            <input
              id="dcf-wacc-slider"
              type="range"
              min={7.0}
              max={13.0}
              step={0.5}
              value={waccPct}
              onChange={(e) => setWaccPct(Number(e.target.value))}
              className="range-slider"
            />
          </label>

          <label style={{ fontSize: "13px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
              <span>5 年後永續增長率（Terminal g）</span>
              <strong className="mono">{terminalPct.toFixed(1)}%</strong>
            </div>
            <input
              id="dcf-term-slider"
              type="range"
              min={2.0}
              max={4.5}
              step={0.5}
              value={terminalPct}
              onChange={(e) => setTerminalPct(Number(e.target.value))}
              className="range-slider"
            />
          </label>
        </div>

        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
            borderRadius: "8px",
            padding: "14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
              市場隱含未來 5 年 FCF 年複合增速（CAGR）
            </div>
            <div style={{ fontSize: "12px", color: "var(--ink-secondary)", marginTop: "2px" }}>
              {impliedCagrPct === null
                ? "該公司 TTM 自由現金流為負數，不適用 FCF 反推模型。"
                : impliedCagrPct > 24
                ? "隱含預期偏高，對季度增長放緩較為敏感。"
                : impliedCagrPct > 14
                ? "隱含中高雙位數增長，需持續驗證盈利兌現。"
                : "隱含增長預期相對溫和，估值安全邊際較闊。"}
            </div>
          </div>
          <div className="mono" style={{ fontSize: "26px", fontWeight: 700, color: "var(--accent-navy)" }}>
            {impliedCagrPct === null ? "N/A" : `${impliedCagrPct.toFixed(1)}%`}
          </div>
        </div>
      </div>

      {/* SEC XBRL Quarterly Financial Acceleration Table */}
      <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div>
            <strong style={{ fontSize: "15px" }}>SEC EDGAR 季度財務體檢（XBRL 已同步）</strong>
            <div className="mono text-muted" style={{ fontSize: "11px" }}>
              {stock.secEntityName} · 同步：{stock.secSyncedAtHkt}
              {latestReport && (
                <>
                  {" "}·{" "}
                  <a
                    href={latestReport.secUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    最新 {latestReport.form} ({latestReport.filingDate}) ↗
                  </a>
                </>
              )}
            </div>
          </div>
          <span className={`badge ${stock.revAccel3Q ? "badge-up" : "badge-neutral"}`}>
            {stock.revAccel3Q ? "近 3 季營收加速" : "非連續加速"}
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>期末日期</th>
                <th>單季營收</th>
                <th>按年 YoY</th>
                <th>毛利 / 營業率</th>
                <th>單季 FCF</th>
              </tr>
            </thead>
            <tbody>
              {stock.quarterlyFacts.map((q) => (
                <tr key={q.endDate || q.period}>
                  <td className="mono">
                    <div>{q.endDate || q.period}</div>
                    <div style={{ fontSize: "10.5px", color: "var(--ink-muted)" }}>
                      {q.period}{q.form ? ` · ${q.form}` : ""}
                    </div>
                  </td>
                  <td className="mono">${q.revenueB.toFixed(2)}B</td>
                  <td
                    className={`mono ${
                      q.revYoY === null
                        ? "text-muted"
                        : q.revYoY >= 0
                        ? "text-up"
                        : "text-down"
                    }`}
                    style={{ fontWeight: 600 }}
                  >
                    {q.revYoY === null ? "—" : `${q.revYoY >= 0 ? "+" : ""}${q.revYoY.toFixed(1)}%`}
                  </td>
                  <td className="mono">
                    <div>{q.grossMargin === null ? "—" : `${q.grossMargin.toFixed(1)}%`}</div>
                    {q.operatingMargin !== null && q.operatingMargin !== undefined && (
                      <div style={{ fontSize: "10.5px", color: "var(--ink-muted)" }}>
                        營利 {q.operatingMargin.toFixed(1)}%
                      </div>
                    )}
                  </td>
                  <td className="mono">
                    {q.fcfB === null ? "—" : `$${q.fcfB.toFixed(2)}B`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {hasNullGrossMargin && (
          <div style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>
            註：醫療保險等金融／保險業 GAAP 財報不列示傳統商品毛利率（顯示為「—」），請對照下方營業利潤率（Operating Margin）評估核心盈利能力。
          </div>
        )}

        <div className="kv-list" style={{ marginTop: "4px" }}>
          <div className="kv-row">
            <span className="text-muted">
              股權激勵 SBC / TTM 營收（{stock.sbcIsLiveSec ? "$0 SEC XBRL" : "模型參考"}）
            </span>
            <span className="mono" style={{ fontWeight: 700 }}>{stock.sbcPctRev.toFixed(1)}%</span>
          </div>
          <div className="kv-row">
            <span className="text-muted">現金 / 長期債務 / 股東權益（$0 SEC XBRL）</span>
            <span className="mono">
              ${stock.cashB?.toFixed(2) ?? "—"}B / ${stock.totalDebtB?.toFixed(2) ?? "—"}B / ${stock.equityB?.toFixed(2) ?? "—"}B
            </span>
          </div>
          <div className="kv-row">
            <span className="text-muted">投資資本回報率 ROIC（模型參考值）</span>
            <span className="mono">{stock.roicPct.toFixed(1)}%</span>
          </div>
          <div className="kv-row">
            <span className="text-muted">淨負債 / EBITDA（模型參考值）</span>
            <span className="mono">{stock.netDebtToEbitda.toFixed(1)}x</span>
          </div>
        </div>
      </div>
    </div>
  );
}
