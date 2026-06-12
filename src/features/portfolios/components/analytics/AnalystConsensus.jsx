// AnalystConsensus.jsx — portfolio-wide analyst view. The master bar is the
// VALUE-WEIGHTED Buy/Hold/Sell consensus (each holding weighted by its current
// market value); the list below shows ALL covered holdings. Bilingual.
import React from "react";
import { makeT, localizeRecommendation } from "../../utils/i18n";

const BUY = "#10b981", HOLD = "#f59e0b", SELL = "#f43f5e";

export default function AnalystConsensus({ consensus, loading, lang = "en" }) {
  const t = makeT(lang);
  const { agg, rows } = consensus;
  const hasData = agg.total > 0;

  // Master bar = value-weighted consensus when available, else count-based.
  const weighted = !!agg.weighted;
  const seg = weighted
    ? { buy: agg.wBuyPct, hold: agg.wHoldPct, sell: agg.wSellPct }
    : { buy: agg.buyPct, hold: agg.holdPct, sell: agg.sellPct };
  const SEG = [
    { key: "buy", label: t("buy"), color: BUY },
    { key: "hold", label: t("holdRating"), color: HOLD },
    { key: "sell", label: t("sell"), color: SELL },
  ];

  const labelMap = { "Strong Buy": t("buy"), Buy: t("buy"), Hold: t("holdRating"), Sell: t("sell"), "Strong Sell": t("sell") };
  const headline = labelMap[agg.label] || agg.label;
  const pillTone =
    /Buy/.test(agg.label) ? "bg-emerald-50 text-emerald-700" : /Sell/.test(agg.label) ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700";

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("analystTitle")}</h3>
        {hasData ? (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pillTone}`}>{headline}</span>
        ) : loading ? (
          <span className="text-xs text-slate-400">{t("loading")}</span>
        ) : null}
      </div>

      {!hasData ? (
        <p className="py-8 text-center text-sm text-slate-400">{loading ? t("fetchingCoverage") : t("analystUsOnly")}</p>
      ) : (
        <>
          {weighted && <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">{t("weightedConsensus")}</p>}
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
            {SEG.map((s) => (<div key={s.key} style={{ width: `${seg[s.key]}%`, backgroundColor: s.color }} />))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-500">
            {SEG.map((s) => (
              <span key={s.key} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.label} {seg[s.key]}%
              </span>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {t("basedOnRatings", { n: agg.total, h: consensus.covered })}
            {agg.meanScore != null ? ` · ${t("mean")} ${agg.meanScore}/5` : ""}.
          </p>

          <ul className="mt-3 divide-y divide-slate-100">
            {rows.map((r) => {
              const buy = r.strongBuy + r.buy;
              const sell = r.sell + r.strongSell;
              const w = (v) => (r.total > 0 ? (v / r.total) * 100 : 0);
              return (
                <li key={r.ticker} className="flex items-center gap-3 py-2 text-sm">
                  <span className="w-16 shrink-0 font-medium text-slate-800">{r.ticker}</span>
                  <span className="flex h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <span style={{ width: `${w(buy)}%`, backgroundColor: BUY }} />
                    <span style={{ width: `${w(r.hold)}%`, backgroundColor: HOLD }} />
                    <span style={{ width: `${w(sell)}%`, backgroundColor: SELL }} />
                  </span>
                  <span className="w-20 shrink-0 text-right text-xs capitalize text-slate-500">
                    {r.recommendationKey ? localizeRecommendation(lang, r.recommendationKey) : `${r.total} ${t("ratings")}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
