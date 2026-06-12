// DividendTracker.jsx — estimated annual/monthly dividend income. Bilingual.
import React, { useMemo } from "react";
import { formatCurrency, formatPercent } from "../utils/format";
import { makeT } from "../utils/i18n";
import DividendSafetyBadge from "./analytics/DividendSafetyBadge";

export default function DividendTracker({ holdings, currency, lang = "en", fundamentals = {} }) {
  const t = makeT(lang);
  const payers = useMemo(
    () => holdings.filter((h) => h.annualDividendBase > 0).sort((a, b) => b.annualDividendBase - a.annualDividendBase),
    [holdings]
  );
  const annual = payers.reduce((s, h) => s + h.annualDividendBase, 0);

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("dividendIncome")}</h3>
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums text-slate-900">{formatCurrency(annual, currency)}{t("perYearSuffix")}</p>
          <p className="text-xs text-slate-500 tabular-nums">{t("perMonthApprox", { amount: formatCurrency(annual / 12, currency) })}</p>
        </div>
      </div>
      {payers.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">{t("noDividendHoldings")}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {payers.map((h) => (
            <li key={h.ticker} className="flex items-center justify-between py-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-800">{h.ticker}</span>
                <span className="text-xs text-slate-400">{formatPercent((h.dividendYield || 0) * 100)} {t("yield")}</span>
                <DividendSafetyBadge fund={fundamentals[h.ticker]} yieldFraction={h.dividendYield} lang={lang} />
              </div>
              <span className="tabular-nums text-slate-700">{formatCurrency(h.annualDividendBase, currency)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
