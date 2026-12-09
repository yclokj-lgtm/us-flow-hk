import { NextResponse } from "next/server";
import { TRACKED_TICKER_LIST } from "@/data/marketData";

interface ParsedFilters {
  revAccel3Q: boolean;
  roicMin: number | null;
  form4BuyOnly: boolean;
  sectorEtf: string | null;
  netCashOrLowDebt: boolean;
}

function parseCantoneseQuery(raw: string): ParsedFilters {
  const q = raw.toLowerCase();
  const filters: ParsedFilters = {
    revAccel3Q: /加速|accel/.test(q),
    roicMin: null,
    form4BuyOnly: /高管|內部人|增持|form\s*4|ceo|cfo/.test(q),
    sectorEtf: null,
    netCashOrLowDebt: /淨現金|低負債|穩健/.test(q),
  };

  const roicMatch = q.match(/roic\s*[>≥大於高於]*\s*(\d+)/i);
  if (roicMatch) {
    filters.roicMin = Number(roicMatch[1]);
  }

  if (/科技|半導體|xlk/.test(q)) filters.sectorEtf = "XLK";
  else if (/工業|電力|散熱|xli/.test(q)) filters.sectorEtf = "XLI";
  else if (/醫療|xlv/.test(q)) filters.sectorEtf = "XLV";

  return filters;
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => ({}));
  const rawQuery =
    body && typeof body === "object" && "query" in body && typeof (body as { query?: unknown }).query === "string"
      ? (body as { query: string }).query
      : "";
  const query = rawQuery.slice(0, 240);

  const filters = parseCantoneseQuery(query);
  const results = TRACKED_TICKER_LIST.filter((s) => {
    if (filters.revAccel3Q && !s.revAccel3Q) return false;
    if (filters.roicMin !== null && s.roicPct < filters.roicMin) return false;
    if (filters.form4BuyOnly && !s.hasForm4Buy90d) return false;
    if (filters.sectorEtf && s.sectorEtf !== filters.sectorEtf) return false;
    if (filters.netCashOrLowDebt && s.netDebtToEbitda > 1.2) return false;
    return true;
  });

  return NextResponse.json({
    filters,
    count: results.length,
    results,
  });
}
