import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_TC } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const notoSansTc = Noto_Sans_TC({
  variable: "--font-tc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

function resolveMetadataBase(): URL {
  const prodUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prodUrl) {
    return new URL(prodUrl.startsWith("http") ? prodUrl : `https://${prodUrl}`);
  }
  const previewUrl = process.env.VERCEL_URL;
  if (previewUrl) {
    return new URL(previewUrl.startsWith("http") ? previewUrl : `https://${previewUrl}`);
  }
  return new URL("http://localhost:3000");
}

const SITE_TITLE = "美股羅盤 US Flow HK｜香港及亞太華人美股宏觀輪動與量化分析";
const SITE_DESCRIPTION =
  "直連 $0 美國財政部、NY Fed、FRED 聯邦公有領域及 SEC EDGAR 官方數據：由宏觀美債息、板塊熱力圖到個股 30 秒透明 6 軸體檢、反推 DCF 及香港 30% 股息稅／愛爾蘭 UCITS 對照工具。";

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "zh_HK",
    type: "website",
    siteName: "美股羅盤 US Flow HK",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-HK"
      className={`${inter.variable} ${notoSansTc.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <SiteHeader />
        <div className="container">{children}</div>
        <footer className="site-footer">
          <div className="container footer-inner">
            <div>
              <strong>美股羅盤 US Flow HK</strong> · Phase 1 $0 官方已同步來源：US Treasury Par/Real Yield Curve &amp; Fiscal Data / NY Fed Markets API / FRED 聯邦公有領域 / SEC EDGAR XBRL &amp; Submissions &amp; Form 4 XML / TradingView 官方嵌入（Phase 2 OHLCV、FINRA 淡倉、13F 與 10-Q Diff 均標示為模型參考或預覽）
            </div>
            <div>
              ⚖️ 全部內容均為非個人化客觀數據與數學工具，絕不構成香港證監會第 4 類或美國 SEC 定義之個人投資、稅務或買賣建議。
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
