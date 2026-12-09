"use client";

import { useMemo, useState } from "react";
import { HK_UCITS_PAIRS } from "@/data/marketData";

export function HkTaxCalculator() {
  const [pairId, setPairId] = useState<string>("voo");
  const [principalUsd, setPrincipalUsd] = useState<number>(100000);
  const [years, setYears] = useState<number>(15);
  const [priceGrowthPct, setPriceGrowthPct] = useState<number>(7.0);

  const pair = useMemo(
    () => HK_UCITS_PAIRS.find((p) => p.id === pairId) ?? HK_UCITS_PAIRS[0],
    [pairId]
  );

  const calc = useMemo(() => {
    const g = priceGrowthPct / 100;
    const y = pair.divYieldPct / 100;
    const usTer = pair.usTerPct / 100;
    const ucitsTer = pair.ucitsTerPct / 100;

    const usRate = g + y * (1 - 0.3) - usTer;
    const ucitsRate = g + y * (1 - 0.15) - ucitsTer;
    const grossRate = g + y - usTer;

    const usFinal = principalUsd * Math.pow(1 + usRate, years);
    const ucitsFinal = principalUsd * Math.pow(1 + ucitsRate, years);
    const usNoTaxFinal = principalUsd * Math.pow(1 + grossRate, years);
    const advantage = ucitsFinal - usFinal;
    const taxDrag = usNoTaxFinal - usFinal;

    return { usFinal, ucitsFinal, advantage, taxDrag };
  }, [pair, principalUsd, years, priceGrowthPct]);

  const maxFinal = Math.max(calc.usFinal, calc.ucitsFinal, 1);
  const overEstateThreshold = principalUsd > 60000;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <section className="panel">
        <div className="two-col-grid">
          {/* Controls */}
          <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label
                htmlFor="hk-tax-pair-select"
                style={{ display: "block", fontSize: "12.5px", fontWeight: 600, marginBottom: "6px" }}
              >
                選擇熱門美股 ETF vs 愛爾蘭 UCITS 對照組合
              </label>
              <select
                id="hk-tax-pair-select"
                value={pairId}
                onChange={(e) => setPairId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-strong)",
                  background: "var(--bg-surface)",
                  color: "var(--ink-primary)",
                  fontSize: "13px",
                }}
              >
                {HK_UCITS_PAIRS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.categoryZh}：{p.usTicker}（30% 稅）vs {p.ucitsTicker}（15% 稅）
                  </option>
                ))}
              </select>
            </div>

            <label style={{ fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>投入本金（美元 USD · 約 HK${Math.round(principalUsd * 7.8).toLocaleString()}）</span>
                <strong className="mono">US${principalUsd.toLocaleString()}</strong>
              </div>
              <input
                id="hk-tax-principal"
                type="range"
                min={10000}
                max={500000}
                step={10000}
                value={principalUsd}
                onChange={(e) => setPrincipalUsd(Number(e.target.value))}
                className="range-slider"
              />
            </label>

            <label style={{ fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>長線持有年期</span>
                <strong className="mono">{years} 年</strong>
              </div>
              <input
                id="hk-tax-years"
                type="range"
                min={3}
                max={30}
                step={1}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="range-slider"
              />
            </label>

            <label style={{ fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>假設年化資本增長（不含息）</span>
                <strong className="mono">{priceGrowthPct.toFixed(1)}%</strong>
              </div>
              <input
                id="hk-tax-growth"
                type="range"
                min={2.0}
                max={12.0}
                step={0.5}
                value={priceGrowthPct}
                onChange={(e) => setPriceGrowthPct(Number(e.target.value))}
                className="range-slider"
              />
            </label>

            <div
              style={{
                padding: "12px",
                borderRadius: "6px",
                background: overEstateThreshold ? "var(--signal-warn-soft)" : "var(--signal-up-soft)",
                fontSize: "12.5px",
                color: "var(--ink-primary)",
              }}
            >
              {overEstateThreshold ? (
                <>
                  <strong className="text-warn">美國遺產稅門檻提示：</strong>投入金額已超過非美稅務居民{" "}
                  <strong className="mono">US$60,000</strong> 免稅額（超出{" "}
                  <span className="mono">US${(principalUsd - 60000).toLocaleString()}</span>
                  ）。美股掛牌 {pair.usTicker} 屬美國應稅資產；愛爾蘭註冊 {pair.ucitsTicker} 屬非美國資產可豁免。
                </>
              ) : (
                <>
                  <strong className="text-up">暫未超 US$60,000 免稅門檻：</strong>
                  但留意 {years} 年複利後資產終值預期超過 US$60,000，屆時美股版本仍會觸及美國遺產稅申報範圍。
                </>
              )}
            </div>
          </div>

          {/* Results */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="two-col-grid">
              <div className="subtle-box">
                <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>美股掛牌（30% 股息預扣稅）</div>
                <div style={{ fontWeight: 700, fontSize: "15px", marginTop: "4px" }}>{pair.usTicker}</div>
                <div className="mono" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px" }}>
                  US${Math.round(calc.usFinal).toLocaleString()}
                </div>
                <div className="mono text-down" style={{ fontSize: "12px", marginTop: "4px" }}>
                  30% 股息稅複利拖累：−US${Math.round(calc.taxDrag).toLocaleString()}
                </div>
                <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "6px" }}>
                  TER {pair.usTerPct}% · 息率 {pair.divYieldPct}% · 須計美國遺產稅
                </div>
              </div>

              <div
                className="subtle-box"
                style={{ background: "var(--bg-surface)", borderColor: "var(--accent-navy)" }}
              >
                <div style={{ fontSize: "12px", color: "var(--accent-navy)", fontWeight: 600 }}>
                  愛爾蘭 UCITS（15% 預扣稅）
                </div>
                <div style={{ fontWeight: 700, fontSize: "15px", marginTop: "4px" }}>{pair.ucitsTicker}</div>
                <div className="mono text-up" style={{ fontSize: "24px", fontWeight: 700, marginTop: "6px" }}>
                  US${Math.round(calc.ucitsFinal).toLocaleString()}
                </div>
                <div className="mono text-up" style={{ fontSize: "12px", fontWeight: 600, marginTop: "4px" }}>
                  {calc.advantage >= 0
                    ? `較美股版本多出 ＋US$${Math.round(calc.advantage).toLocaleString()}`
                    : `因費用率差，微少 −US$${Math.round(Math.abs(calc.advantage)).toLocaleString()}`}
                </div>
                <div style={{ fontSize: "12px", color: "var(--signal-up)", marginTop: "6px" }}>
                  TER {pair.ucitsTerPct}% · {pair.ucitsType} · 免美國遺產稅
                </div>
              </div>
            </div>

            <div className="subtle-box" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <strong style={{ fontSize: "13px" }}>{years} 年複利終值視覺化對比</strong>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
                  <span>{pair.usTicker}（美股 30% 預扣稅）</span>
                  <span className="mono">US${Math.round(calc.usFinal).toLocaleString()}</span>
                </div>
                <div className="bar-track" style={{ height: "12px" }}>
                  <div
                    style={{
                      width: `${(calc.usFinal / maxFinal) * 100}%`,
                      background: "var(--chart-slate)",
                    }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
                  <span>{pair.ucitsTicker}（愛爾蘭 15% 預扣稅）</span>
                  <span className="mono text-up" style={{ fontWeight: 700 }}>
                    US${Math.round(calc.ucitsFinal).toLocaleString()}
                  </span>
                </div>
                <div className="bar-track" style={{ height: "12px" }}>
                  <div
                    style={{
                      width: `${(calc.ucitsFinal / maxFinal) * 100}%`,
                      background: "var(--signal-up)",
                    }}
                  />
                </div>
              </div>

              <p style={{ margin: "4px 0 0", fontSize: "12px", color: "var(--ink-secondary)" }}>
                <strong>實戰註解：</strong>
                {pair.noteZh}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reference Table */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">港人常用美股 ETF vs 愛爾蘭 UCITS 速查表</h2>
            <p className="panel-sub">
              純屬公開產品資料與美愛／香港稅制數學整理，不構成個人稅務或投資建議；買賣倫敦交易所 UCITS 時請同時留意券商佣金與買賣差價。
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>資產類別</th>
                <th>美股 ETF (30% 稅)</th>
                <th>愛爾蘭 UCITS (15% 稅)</th>
                <th>上市地點</th>
                <th>股息處理</th>
                <th>費用率對比</th>
              </tr>
            </thead>
            <tbody>
              {HK_UCITS_PAIRS.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 600 }}>{item.categoryZh}</td>
                  <td className="mono">{item.usTicker}</td>
                  <td className="mono text-up" style={{ fontWeight: 700 }}>{item.ucitsTicker}</td>
                  <td>{item.ucitsExchange}</td>
                  <td>{item.ucitsType}</td>
                  <td className="mono">
                    {item.usTerPct}% vs {item.ucitsTerPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
