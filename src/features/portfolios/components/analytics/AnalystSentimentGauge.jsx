// AnalystSentimentGauge.jsx — semicircle gauge (Strong Sell → Strong Buy) driven
// by Yahoo's recommendationMean (1=Strong Buy … 5=Strong Sell). Pure SVG.
// Falls back to a friendly "US equities only" note for KWD/Crypto with no coverage.
import React from "react";
import { sentiment } from "../../utils/grades";
import { makeT } from "../../utils/i18n";

const CX = 100;
const CY = 100;
const R = 80;

// fraction 0..1 (0 = Strong Sell / left, 1 = Strong Buy / right) -> point on arc.
function polar(frac) {
  const a = Math.PI * (1 - frac); // π (left) → 0 (right)
  return [CX + R * Math.cos(a), CY - R * Math.sin(a)];
}
function arcPath(f0, f1) {
  const [x0, y0] = polar(f0);
  const [x1, y1] = polar(f1);
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

export default function AnalystSentimentGauge({ mean, lang = "en", title }) {
  const t = makeT(lang);
  const s = sentiment(mean);

  return (
    <div className="rounded-[1.75rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-1 text-sm font-semibold text-slate-700">{title || t("sentimentTitle")}</h3>
      {!s ? (
        <p className="px-4 py-8 text-center text-sm text-slate-400">{t("analystUsOnly")}</p>
      ) : (
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 200 120" className="w-full max-w-[260px]">
            {/* colored bands: sell (red) | hold (amber) | buy (green) */}
            <path d={arcPath(0, 1 / 3)} fill="none" stroke="#fda4af" strokeWidth="9" strokeLinecap="round" />
            <path d={arcPath(1 / 3, 2 / 3)} fill="none" stroke="#fde68a" strokeWidth="9" />
            <path d={arcPath(2 / 3, 1)} fill="none" stroke="#a7f3d0" strokeWidth="9" strokeLinecap="round" />
            {/* needle */}
            {(() => {
              const [nx, ny] = polar(s.fraction);
              return <line x1={CX} y1={CY} x2={nx} y2={ny} stroke={s.color} strokeWidth="2.5" strokeLinecap="round" />;
            })()}
            <circle cx={CX} cy={CY} r="5" fill={s.color} />
          </svg>
          <div className="-mt-3 text-center">
            <p className="text-lg font-semibold" style={{ color: s.color }}>{t(s.labelKey)}</p>
            <p className="text-xs text-slate-400">{t("mean")} {s.mean}/5</p>
          </div>
          {(() => {
            const key = mean <= 2.5 ? "footGaugeBuy" : mean <= 3.5 ? "footGaugeHold" : "footGaugeSell";
            return <p className="mt-4 w-full border-t border-slate-100 pt-3 text-center text-xs text-slate-400">{t(key, { mean: s.mean })}</p>;
          })()}
        </div>
      )}
    </div>
  );
}
