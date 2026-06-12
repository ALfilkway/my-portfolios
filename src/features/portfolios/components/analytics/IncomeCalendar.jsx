// IncomeCalendar.jsx — 12-month dividend-income forecast (estimated). Bilingual.
import React from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { formatCurrency } from "../../utils/format";
import { makeT, localize } from "../../utils/i18n";

export default function IncomeCalendar({ data, currency, lang = "en" }) {
  const t = makeT(lang);
  const total = data.reduce((s, d) => s + d.amount, 0);
  const tip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow">
        <p className="font-medium text-slate-900">{localize(lang, label)}</p>
        <p className="text-slate-600 tabular-nums">{formatCurrency(payload[0].value, currency)}</p>
        <p className="mt-1 max-w-[200px] text-xs text-slate-400">{t("tipIncomeCalendar")}</p>
      </div>
    );
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("incomeCalendar")}</h3>
        <span className="text-xs text-slate-400">{t("est12mo", { amount: formatCurrency(total, currency) })}</span>
      </div>
      {total <= 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">{t("noProjectedIncome")}</p>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ left: 4, right: 8, top: 8, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="label" tickFormatter={(v) => localize(lang, v)} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={44} />
            <Tooltip cursor={{ fill: "#f1f5f9" }} content={tip} />
            <Bar dataKey="amount" fill="#16a34a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
      <p className="mt-1 text-[11px] text-slate-400">{t("forecastNote")}</p>
    </div>
  );
}
