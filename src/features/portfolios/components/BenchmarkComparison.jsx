// BenchmarkComparison.jsx — portfolio return vs. benchmark on a shared scale. Bilingual.
import React from "react";
import { formatPercent } from "../utils/format";
import { makeT } from "../utils/i18n";

function Bar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min(Math.abs(value) / max, 1) * 50 : 0;
  const positive = value >= 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className={`tabular-nums font-semibold ${positive ? "text-emerald-600" : "text-red-600"}`}>{formatPercent(value)}</span>
      </div>
      <div className="relative h-3 w-full rounded-full bg-slate-100">
        <div className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-slate-300" />
        <div className="absolute top-0 h-3 rounded-full" style={{ backgroundColor: color, width: `${pct}%`, left: positive ? "50%" : `${50 - pct}%` }} />
      </div>
    </div>
  );
}

export default function BenchmarkComparison({ comparison, benchmarkLabel = "SPY", lang = "en" }) {
  const t = makeT(lang);
  const { portfolioReturnPct, benchmarkReturnPct, alpha } = comparison;
  const max = Math.max(Math.abs(portfolioReturnPct), Math.abs(benchmarkReturnPct), 1);
  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("benchmarkComparison")}</h3>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${alpha >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {alpha >= 0 ? t("outperforming") : t("lagging")} {formatPercent(alpha)}
        </span>
      </div>
      <div className="space-y-3">
        <Bar label={t("myPortfolio")} value={portfolioReturnPct} max={max} color="#8b5cf6" />
        <Bar label={benchmarkLabel} value={benchmarkReturnPct} max={max} color="#64748b" />
      </div>
      {(() => {
        const d = Math.abs(alpha).toFixed(2);
        const key = alpha > 0.5 ? "footBenchAlpha" : alpha < -0.5 ? "footBenchBeta" : "footBenchTrack";
        return <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">{t(key, { d })}</p>;
      })()}
    </div>
  );
}
