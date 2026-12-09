import type { Metadata } from "next";
import { ScreenerClient } from "@/components/ScreenerClient";

export const metadata: Metadata = {
  title: "講人話美股量化選股器｜美股羅盤 US Flow HK",
  description:
    "用廣東話輸入選股條件，自動編譯為透明可編輯 Filter Chips 並執行確定性篩選：SEC 營收加速、ROIC、Form 4 高管公開增持。",
};

export default function ScreenerPage() {
  return (
    <main className="page-main">
      <div className="page-title-block">
        <div>
          <h1 className="page-h1">講人話美股量化選股器</h1>
          <p className="page-lead">
            將自然語言轉譯成確定性白名單篩選條件（Filter Chips），杜絕 AI 幻覺，純客觀數據篩股。
          </p>
        </div>
      </div>
      <ScreenerClient />
    </main>
  );
}
