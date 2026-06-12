// AllocationCharts.jsx — Soft UI donuts (by asset type + by broker). Center shows
// the largest slice's share with a muted "Total" label; legend lists each slice
// as "● Label (pct%)". No labels inside the slices. Bilingual.
import React from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { formatCurrency } from "../utils/format";
import { makeT, localize } from "../utils/i18n";

const PALETTE = ["#8b5cf6", "#16a34a", "#f59e0b", "#db2777", "#7c3aed", "#0891b2", "#dc2626", "#65a30d", "#9333ea", "#0d9488"];
const pctText = (v) => `${Math.round(v)}%`;

function Donut({ title, data, currency, tipText, emptyText, totalLabel = "Total", nameFmt = (v) => v }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const withPct = data.map((d) => ({ ...d, pct: total > 0 ? (d.value / total) * 100 : 0 }));
  const largest = withPct.reduce((m, d) => (d.pct > m ? d.pct : m), 0);

  const renderTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const p = payload[0];
    const pct = total > 0 ? ((p.value / total) * 100).toFixed(1) : "0.0";
    return (
      <div className="rounded-xl border border-slate-100 bg-white px-3 py-2 text-sm shadow-soft">
        <p className="font-medium text-slate-900">{nameFmt(p.name)}</p>
        <p className="text-slate-600 tabular-nums">{formatCurrency(p.value, currency)} · {pct}%</p>
        <p className="mt-1 max-w-[200px] text-xs text-slate-400">{tipText}</p>
      </div>
    );
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{title}</h3>
      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">{emptyText}</p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-[210px] w-full sm:w-1/2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={withPct} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={64} outerRadius={92} paddingAngle={2} stroke="none">
                  {withPct.map((_, i) => (<Cell key={i} fill={PALETTE[i % PALETTE.length]} />))}
                </Pie>
                <Tooltip content={renderTooltip} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
              <span className="text-2xl font-bold tabular-nums text-slate-900">{pctText(largest)}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400">{totalLabel}</span>
            </div>
          </div>
          <ul className="w-full space-y-2 sm:w-1/2">
            {withPct.map((d, i) => (
              <li key={d.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                  {nameFmt(d.name)} <span className="text-slate-400">({pctText(d.pct)})</span>
                </span>
                <span className="tabular-nums font-medium text-slate-800">{formatCurrency(d.value, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AllocationCharts({ byAssetType, byPortfolio, currency, lang = "en" }) {
  const t = makeT(lang);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Donut title={t("allocByAssetType")} data={byAssetType} currency={currency} tipText={t("tipAllocAssetType")} emptyText={t("noData")} totalLabel={t("total")} nameFmt={(v) => localize(lang, v)} />
      <Donut title={t("allocByBroker")} data={byPortfolio} currency={currency} tipText={t("tipAllocBroker")} emptyText={t("noData")} totalLabel={t("total")} />
    </div>
  );
}
