// MetricsSummary.jsx — top KPI row. Soft UI: subtle tone-tinted gradient cards
// with a soft border. All values in the display base currency. Bilingual.
import React from "react";
import { formatCurrency, formatPercent, pnlClass } from "../utils/format";
import { makeT } from "../utils/i18n";

// tone -> { gradient, ring, value } classes for the Soft UI card surface.
const TONES = {
  neutral: { grad: "from-white to-violet-50/40", ring: "ring-slate-100", val: "text-slate-900" },
  pos: { grad: "from-white to-emerald-50/60", ring: "ring-emerald-100/70", val: "text-emerald-600" },
  neg: { grad: "from-white to-rose-50/60", ring: "ring-rose-100/70", val: "text-rose-500" },
  gold: { grad: "from-white to-amber-50/50", ring: "ring-amber-100/70", val: "text-slate-900" },
};

function Card({ label, primary, secondary, tone = "neutral" }) {
  const tn = TONES[tone] || TONES.neutral;
  return (
    <div className={`rounded-[2rem] bg-gradient-to-br ${tn.grad} p-6 shadow-soft ring-1 ${tn.ring}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold tabular-nums ${tn.val}`}>{primary}</p>
      {secondary != null && (
        <p className={`mt-1 text-sm font-medium tabular-nums ${secondary.class || "text-slate-500"}`}>{secondary.text}</p>
      )}
    </div>
  );
}

export default function MetricsSummary({ totals, currency, lang = "en" }) {
  const t = makeT(lang);
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <Card label={t("totalValue")} primary={formatCurrency(totals.valueBase, currency)} tone="gold" />
      <Card
        label={t("unrealizedPnl")}
        primary={formatCurrency(totals.unrealizedBase, currency)}
        tone={totals.unrealizedBase >= 0 ? "pos" : "neg"}
        secondary={{ text: formatPercent(totals.unrealizedPct), class: pnlClass(totals.unrealizedBase) }}
      />
      <Card
        label={t("dailyChange")}
        primary={formatCurrency(totals.dayChangeBase, currency)}
        tone={totals.dayChangeBase >= 0 ? "pos" : "neg"}
        secondary={{ text: formatPercent(totals.dayChangePct), class: pnlClass(totals.dayChangeBase) }}
      />
      <Card
        label={t("estAnnualDividends")}
        primary={formatCurrency(totals.annualDividendBase, currency)}
        secondary={{ text: `${formatPercent(totals.dividendYieldPct)} ${t("yield")}`, class: "text-slate-500" }}
      />
    </div>
  );
}
