import type { Metadata } from "next";
import { HkTaxCalculator } from "@/components/HkTaxCalculator";

export const metadata: Metadata = {
  title: "香港 30% 美股股息稅計算機 & 愛爾蘭 UCITS ETF 對照鏡（VOO vs CSPX）｜美股羅盤",
  description:
    "專為香港及亞太非美稅務居民設計：一鍵試算美股 ETF（30% 預扣稅＋US$60,000 遺產稅門檻）對比愛爾蘭 UCITS ETF（15% 預扣稅＋免美國遺產稅）嘅長線複利差距。",
};

export default function HkTaxPage() {
  return (
    <main className="page-main">
      <div className="page-title-block">
        <div>
          <h1 className="page-h1">香港 30% 美股股息稅 &amp; 愛爾蘭 UCITS ETF 對照鏡</h1>
          <p className="page-lead">
            歐美大廠唔會幫香港人計嘅真實回報盲點：即時比較 VOO vs CSPX、QQQ vs CNDX、SCHD vs FUSD、VT vs VWRA。
          </p>
        </div>
      </div>
      <HkTaxCalculator />
    </main>
  );
}
