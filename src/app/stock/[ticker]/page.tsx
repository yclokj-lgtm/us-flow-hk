import type { Metadata } from "next";
import Link from "next/link";
import { STOCK_PROFILES, TRACKED_TICKER_LIST } from "@/data/marketData";
import { StockDetailTabs } from "@/components/StockDetailTabs";
import { TradingViewEmbed } from "@/components/TradingViewEmbed";

function sanitizeTicker(raw: string): string {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  return decoded.toUpperCase().replace(/[^A-Z0-9.:-]/g, "").slice(0, 16) || "NVDA";
}

export function generateStaticParams() {
  return TRACKED_TICKER_LIST.map((s) => ({ ticker: s.ticker }));
}

export async function generateMetadata({
  params,
}: PageProps<"/stock/[ticker]">): Promise<Metadata> {
  const { ticker } = await params;
  const upper = sanitizeTicker(ticker);
  const profile = STOCK_PROFILES[upper];
  return {
    title: profile
      ? `${profile.ticker}（${profile.nameZh}）美股走勢與 30 秒量化體檢｜美股羅盤 US Flow HK`
      : `${upper} 美股互動走勢圖與港人稅務參考｜美股羅盤 US Flow HK`,
    description: profile
      ? `查閱 ${profile.ticker} 透明 6 軸量化雷達、SEC EDGAR 官方季度財報、互動反推 DCF、Form 4 申報及香港 30% 股息稅視角。`
      : `即時查閱 ${upper} TradingView 互動走勢圖，並對比香港 30% 股息預扣稅與愛爾蘭 UCITS 方案。`,
  };
}

export default async function StockPage({
  params,
}: PageProps<"/stock/[ticker]">) {
  const { ticker } = await params;
  const upper = sanitizeTicker(ticker);
  const profile = STOCK_PROFILES[upper];

  if (!profile) {
    return (
      <main className="page-main">
        <div className="page-title-block">
          <div>
            <h1 className="page-h1 mono">{upper} · 即時互動走勢與工具頁</h1>
            <p className="page-lead">
              此代號暫未收錄於 Phase 1 預載深度 SEC 樣本庫，但你仍可直接查看官方 TradingView 互動 K 線圖或跳轉試算香港股息稅。
            </p>
          </div>
          <Link href="/tools/hk-tax" className="btn btn-primary btn-sm">
            香港 30% 稅試算 →
          </Link>
        </div>

        <section className="panel">
          <TradingViewEmbed variant="chart" symbol={upper} height={480} />
        </section>

        <section className="panel">
          <h2 className="panel-title" style={{ marginBottom: "10px" }}>
            已收錄完整 30 秒量化體檢（SEC 官方 XBRL ＋ 6 軸雷達 ＋ 反推 DCF）嘅美股樣本
          </h2>
          <div className="chip-row">
            {TRACKED_TICKER_LIST.map((s) => (
              <Link key={s.ticker} href={`/stock/${s.ticker}`} className="btn btn-secondary btn-sm mono">
                {s.ticker} · {s.nameZh}
              </Link>
            ))}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page-main">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
        <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
          <Link href="/" className="text-link">大市宏觀</Link> / <span className="mono">{profile.ticker}</span>
        </div>
        <div className="chip-row">
          <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>快速切換：</span>
          {TRACKED_TICKER_LIST.map((s) => (
            <Link
              key={s.ticker}
              href={`/stock/${s.ticker}`}
              className={`btn btn-sm mono ${s.ticker === profile.ticker ? "btn-primary" : "btn-secondary"}`}
            >
              {s.ticker}
            </Link>
          ))}
        </div>
      </div>

      <StockDetailTabs stock={profile} />
    </main>
  );
}
