// RebalancingAlerts.jsx — current vs. target allocation, flags drift > threshold. Bilingual.
import React from "react";
import { formatCurrency, formatPercent } from "../utils/format";
import { makeT, localize } from "../utils/i18n";

const ACTION_STYLE = { TRIM: "bg-red-50 text-red-700", ADD: "bg-emerald-50 text-emerald-700", HOLD: "bg-slate-100 text-slate-500" };

export default function RebalancingAlerts({ rebalance, targets, onTargetChange, currency, lang = "en" }) {
  const t = makeT(lang);
  const { rows, breaches, targetSum, thresholdPct } = rebalance;
  const actionLabel = (a) => (a === "HOLD" ? t("hold") : a === "TRIM" ? t("trim") : t("addAction"));

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">
          {t("smartRebalancing")}
          <span className="ml-2 text-xs font-normal text-slate-400">{t("driftThreshold")} ±{thresholdPct}%</span>
        </h3>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${breaches > 0 ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
          {breaches > 0 ? `${breaches} ${breaches > 1 ? t("alerts") : t("alert")}` : t("onTarget")}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-2 py-1.5 text-left">{t("assetTypeCol")}</th>
              <th className="px-2 py-1.5 text-right">{t("currentCol")}</th>
              <th className="px-2 py-1.5 text-right">{t("targetCol")}</th>
              <th className="px-2 py-1.5 text-right">{t("driftCol")}</th>
              <th className="px-2 py-1.5 text-right">{t("actionCol")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.assetType} className={`border-b border-slate-50 ${r.breach ? "bg-amber-50/40" : ""}`}>
                <td className="px-2 py-2 font-medium text-slate-800">{localize(lang, r.assetType)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{r.currentPct.toFixed(1)}%</td>
                <td className="px-2 py-2 text-right">
                  <div className="inline-flex items-center">
                    <input
                      type="number" min="0" max="100" value={targets[r.assetType] ?? 0}
                      onChange={(e) => onTargetChange(r.assetType, e.target.value)}
                      className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-right text-sm focus:border-violet-400 focus:outline-none"
                    />
                    <span className="ml-0.5 text-slate-400">%</span>
                  </div>
                </td>
                <td className={`px-2 py-2 text-right tabular-nums ${r.drift > 0 ? "text-red-600" : r.drift < 0 ? "text-amber-600" : "text-slate-400"}`}>
                  {formatPercent(r.drift, 1)}
                </td>
                <td className="px-2 py-2 text-right">
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${ACTION_STYLE[r.action]}`}>
                    {r.action === "HOLD" ? t("hold") : `${actionLabel(r.action)} ${formatCurrency(r.amountBase, currency)}`}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {Math.abs(targetSum - 100) > 0.01 && (
        <p className="mt-2 text-xs text-amber-600">{t("targetsSumWarn", { sum: targetSum.toFixed(1) })}</p>
      )}
    </div>
  );
}
