// IncomeGoalProgress.jsx — progress toward a user-defined annual income target. Bilingual.
import React from "react";
import { formatCurrency } from "../../utils/format";
import { makeT } from "../../utils/i18n";

export default function IncomeGoalProgress({ annual, target, currency, onTargetChange, lang = "en" }) {
  const t = makeT(lang);
  const pct = target > 0 ? Math.min((annual / target) * 100, 100) : 0;
  const reached = target > 0 && annual >= target;
  const remaining = Math.max(target - annual, 0);

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("incomeGoal")}</h3>
        <div className="flex items-center gap-1 text-sm">
          <span className="text-slate-400">{t("target")}</span>
          <input
            type="number" min="0" step="any" value={target}
            onChange={(e) => onTargetChange(Number(e.target.value) || 0)}
            className="w-24 rounded border border-slate-200 px-2 py-0.5 text-right tabular-nums focus:border-violet-400 focus:outline-none"
          />
          <span className="text-slate-400">{currency}{t("perYrUnit")}</span>
        </div>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-2xl font-semibold tabular-nums text-slate-900">{formatCurrency(annual, currency)}</p>
          <p className="text-xs text-slate-500">{t("estAnnualIncome")}</p>
        </div>
        <p className={`text-sm font-semibold tabular-nums ${reached ? "text-emerald-600" : "text-slate-600"}`}>{pct.toFixed(0)}%</p>
      </div>
      <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-3 rounded-full transition-all ${reached ? "bg-emerald-500" : "bg-violet-500"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {reached ? t("targetReached") : t("remainingToTarget", { amount: formatCurrency(remaining, currency) })}
      </p>
      {(() => {
        const key = reached ? "footIncomeAchieved" : pct >= 50 ? "footIncomeMomentum" : "footIncomeFoundational";
        return <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">{t(key, { ccy: currency, pct: pct.toFixed(0) })}</p>;
      })()}
    </div>
  );
}
