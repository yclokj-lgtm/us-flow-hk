"use client";

import { useEffect, useRef } from "react";

interface TradingViewEmbedProps {
  variant: "heatmap" | "chart" | "mini-overview";
  symbol?: string;
  height?: number;
}

export function TradingViewEmbed({
  variant,
  symbol = "NASDAQ:NVDA",
  height = 440,
}: TradingViewEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.innerHTML = "";

    const widgetHost = document.createElement("div");
    widgetHost.className = "tradingview-widget-container__widget";
    widgetHost.style.height = `${height}px`;
    widgetHost.style.width = "100%";
    container.appendChild(widgetHost);

    const script = document.createElement("script");
    script.type = "text/javascript";
    script.async = true;

    if (variant === "heatmap") {
      script.src =
        "https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js";
      script.innerHTML = JSON.stringify({
        exchanges: [],
        dataSource: "SPX500",
        grouping: "sector",
        blockSize: "market_cap_basic",
        blockColor: "change",
        locale: "zh_TW",
        symbolUrl: "",
        colorTheme: "light",
        hasTopBar: false,
        isDataSetEnabled: false,
        isZoomEnabled: true,
        hasSymbolTooltip: true,
        isMonoSize: false,
        width: "100%",
        height,
      });
    } else if (variant === "chart") {
      script.src =
        "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
      script.innerHTML = JSON.stringify({
        autosize: false,
        width: "100%",
        height,
        symbol,
        interval: "D",
        timezone: "Asia/Hong_Kong",
        theme: "light",
        style: "1",
        locale: "zh_TW",
        allow_symbol_change: true,
        studies: ["STD;EMA", "STD;Volume"],
        support_host: "https://www.tradingview.com",
      });
    } else {
      script.src =
        "https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js";
      script.innerHTML = JSON.stringify({
        colorTheme: "light",
        dateRange: "3M",
        showChart: true,
        locale: "zh_TW",
        width: "100%",
        height,
        isTransparent: true,
        showSymbolLogo: true,
        showFloatingTooltip: false,
        tabs: [
          {
            title: "美股大市與波動",
            symbols: [
              { s: "FOREXCOM:SPXUSD", d: "標普 500" },
              { s: "FOREXCOM:NSXUSD", d: "納斯達克 100" },
              { s: "TVC:VIX", d: "恐慌指數 VIX" },
              { s: "TVC:DXY", d: "美元指數 DXY" },
            ],
          },
        ],
      });
    }

    container.appendChild(script);

    return () => {
      container.innerHTML = "";
    };
  }, [variant, symbol, height]);

  return (
    <div className="tv-frame-box">
      <div
        ref={containerRef}
        className="tradingview-widget-container"
        style={{ minHeight: `${height}px`, width: "100%" }}
      />
      <div
        style={{
          padding: "6px 12px",
          fontSize: "11px",
          color: "var(--ink-muted)",
          borderTop: "1px solid var(--border-hairline)",
          background: "var(--bg-canvas)",
          display: "flex",
          justifyContent: "space-between",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <span>圖表與報價由 TradingView 官方 Embedded Widget 合法提供（$0 交易所再分發牌照風險）</span>
        <a
          href="https://www.tradingview.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
        >
          TradingView ↗
        </a>
      </div>
    </div>
  );
}
