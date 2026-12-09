import Link from "next/link";
import {
  HKT_CATALYSTS,
  MACRO_INDICATORS,
  MORNING_BRIEF_0730,
  OPEN_MARKET_FORM4_BUY_COUNT,
  RECENT_FORM4_FILINGS,
  SNAPSHOT_META,
  TRACKED_TICKER_LIST,
} from "@/data/marketData";
import { LiveMacroStrip } from "@/components/LiveMacroStrip";
import { SectorWorkbench } from "@/components/SectorWorkbench";
import { TradingViewEmbed } from "@/components/TradingViewEmbed";

export default function HomePage() {
  return (
    <main className="page-main">
      {/* Page Title */}
      <div className="page-title-block">
        <div>
          <h1 className="page-h1">美股宏觀氣候與板塊資金輪動工作台</h1>
          <p className="page-lead">
            直連 US Treasury、NY Fed、FRED 聯邦公有領域與 SEC EDGAR 官方數據，一屏掌握美債息、利率與板塊資金分佈（示範與 Phase 2 項目均獨立標示）。
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {TRACKED_TICKER_LIST.map((s) => (
            <Link key={s.ticker} href={`/stock/${s.ticker}`} className="btn btn-secondary btn-sm mono">
              {s.ticker}
            </Link>
          ))}
        </div>
      </div>

      {/* FIRST SCREEN PRIORITY 1: Real $0 Official Macro Climate Strip */}
      <LiveMacroStrip
        initialIndicators={MACRO_INDICATORS}
        initialSyncedAtHkt={SNAPSHOT_META.syncedAtHkt}
        liquidityFootnotes={SNAPSHOT_META.liquidityFootnotes}
      />

      {/* FIRST SCREEN PRIORITY 2: Primary Sector Heatmap / Rotation Workbench + Market Weather Sidebar */}
      <div className="workspace-grid">
        <SectorWorkbench />

        <aside style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <section className="panel" aria-labelledby="market-weather-title">
            <div className="panel-header" style={{ marginBottom: "10px" }}>
              <div>
                <h2 id="market-weather-title" className="panel-title">
                  大市指數與 VIX 波動
                </h2>
                <p className="panel-sub">TradingView 官方嵌入（合規避開 FRED 第三方版權序列）</p>
              </div>
              <span className="badge badge-neutral">TradingView 即時行情</span>
            </div>
            <TradingViewEmbed variant="mini-overview" height={340} />
          </section>

          <section className="panel" aria-labelledby="hk-quick-tools-title">
            <h2 id="hk-quick-tools-title" className="panel-title" style={{ marginBottom: "10px" }}>
              港人專屬工具入口
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <Link href="/tools/hk-tax" className="subtle-box" style={{ display: "block" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "13px" }}>
                  <span>30% 股息稅 &amp; 愛爾蘭 UCITS 對照鏡</span>
                  <span className="text-link">即算 →</span>
                </div>
                <p className="panel-sub">一鍵對比 VOO vs CSPX 複利差距與 US$60,000 遺產稅門檻。</p>
              </Link>
              <Link href="/screener" className="subtle-box" style={{ display: "block" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "13px" }}>
                  <span>講人話多維量化選股器</span>
                  <span className="text-link">即試 →</span>
                </div>
                <p className="panel-sub">廣東話條件轉確定性 Filter Chips，按真實 SEC 財報增速篩股。</p>
              </Link>
            </div>
          </section>
        </aside>
      </div>

      {/* SECOND SCREEN: Dynamic Morning Brief Strip */}
      <section className="panel" aria-labelledby="morning-brief-title">
        <div className="panel-header">
          <div>
            <h2 id="morning-brief-title" className="panel-title">
              07:30 HKT 美股晨報速覽（由官方快照自動生成）
            </h2>
            <p className="panel-sub">{MORNING_BRIEF_0730.headline}</p>
          </div>
          <span className="badge badge-navy mono">{MORNING_BRIEF_0730.dateHkt}</span>
        </div>

        <div className="three-col-grid">
          {MORNING_BRIEF_0730.bullets.map((b) => (
            <div key={b.tag} className="subtle-box">
              <div style={{ fontWeight: 700, fontSize: "12.5px", marginBottom: "4px", color: "var(--accent-navy)" }}>
                {b.tag}
              </div>
              <p style={{ margin: 0, fontSize: "12.5px", color: "var(--ink-secondary)" }}>{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* THIRD SCREEN: Real SEC Form 4 Filings Radar + HKT Reference Catalyst Calendar */}
      <div className="workspace-grid">
        <section className="panel" aria-labelledby="form4-radar-title">
          <div className="panel-header">
            <div>
              <h2 id="form4-radar-title" className="panel-title">
                SEC Form 4 高管最新申報雷達（官方 XML 實時解析）
              </h2>
              <p className="panel-sub">
                {OPEN_MARKET_FORM4_BUY_COUNT > 0
                  ? `最新同步偵測到 ${OPEN_MARKET_FORM4_BUY_COUNT} 筆公開市場買入 (P)（已剔除 10b5-1）；同步時間 ${SNAPSHOT_META.syncedAtHkt}。`
                  : `最近同步之 5 隻追蹤美股暫無公開市場買入 (P)，下表如實列出最新官方 Form 4 申報代碼與 10b5-1 標記（同步 ${SNAPSHOT_META.syncedAtHkt}）。`}
              </p>
            </div>
            <span className="badge badge-up">$0 SEC Form 4 已同步</span>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>代號</th>
                  <th>申報人與職務</th>
                  <th>交易代碼</th>
                  <th>股數 / 申報金額</th>
                  <th>申報日期</th>
                  <th style={{ textAlign: "right" }}>查閱</th>
                </tr>
              </thead>
              <tbody>
                {RECENT_FORM4_FILINGS.slice(0, 8).map((row) => (
                  <tr key={`${row.ticker}-${row.filingDate}-${row.insider}-${row.shares}`}>
                    <td>
                      <Link href={`/stock/${row.ticker}`} className="text-link mono">
                        {row.ticker}
                      </Link>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{row.nameZh}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: "12.5px" }}>{row.insider}</div>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{row.role}</div>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", alignItems: "center" }}>
                        <span
                          className={`badge mono ${
                            row.transactionCode === "P"
                              ? "badge-up"
                              : row.transactionCode === "S"
                              ? "badge-down"
                              : "badge-neutral"
                          }`}
                        >
                          {row.transactionLabelZh}
                        </span>
                        {row.is10b51 && <span className="badge badge-warn mono">10b5-1</span>}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: "12.5px" }}>
                      <div>{row.shares.toLocaleString()} 股</div>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                        {row.valueUsd > 0 ? `US$${row.valueUsd.toLocaleString()}` : "非現金／贈與"}
                      </div>
                    </td>
                    <td className="mono text-muted">{row.filingDate}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <Link href={`/stock/${row.ticker}`} className="text-link" style={{ marginRight: "10px" }}>
                        體檢
                      </Link>
                      <a
                        href={row.secUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                        style={{ fontSize: "12px" }}
                      >
                        SEC 原文 ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" aria-labelledby="catalyst-hkt-title">
          <div className="panel-header">
            <div>
              <h2 id="catalyst-hkt-title" className="panel-title">
                例行關鍵催化劑窗口（香港時間 HKT）
              </h2>
              <p className="panel-sub">參考日程 · 統一換算 HKT，避免計錯夏／冬令時差</p>
            </div>
            <span className="badge badge-neutral">參考日程</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {HKT_CATALYSTS.map((cat) => (
              <div key={cat.title} className="subtle-box">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", alignItems: "center" }}>
                  <strong style={{ fontSize: "13px" }}>{cat.title}</strong>
                  <span
                    className={`badge mono ${
                      cat.impact === "high" ? "badge-warn" : "badge-neutral"
                    }`}
                  >
                    {cat.hktTime}
                  </span>
                </div>
                <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "4px" }}>
                  {cat.sub} · {cat.source}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
