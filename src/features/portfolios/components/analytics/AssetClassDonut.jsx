// AssetClassDonut.jsx — Soft UI donut of asset-class distribution. Center shows
// the largest slice's share with a muted "Total" label; legend lists "Label (pct%)".
// No in-slice labels. Bilingual (EN/AR).
import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "../../utils/format";
import { makeT, localize } from "../../utils/i18n";

const PALETTE = ["#8b5cf6", "#16a34a", "#f59e0b", "#db2777", "#7c3aed", "#0891b2", "#dc2626", "#65a30d"];
const pctText = (v) => `${Math.round(v)}%`;

export default function AssetClassDonut({ data, currency, lang = "en" }) {
  const t = makeT(lang);
  const total = data.reduce((s, d) => s + d.value, 0);
  const withPct = data.map((d) => ({ ...d, pct: total > 0 ? (d.value / total) * 100 : 0 }));
  const largest = withPct.reduce((m, d) => (d.pct > m ? d.pct : m), 0);

  const tip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const p = payload[0];
    return (
      <div className="rounded-xl border border-slate-100 bg-white px-3 py-2 text-sm shadow-soft">
        <p className="font-medium text-slate-900">{localize(lang, p.name)}</p>
        <p className="text-slate-600 tabular-nums">{formatCurrency(p.value, currency)} · {((p.value / total) * 100).toFixed(1)}%</p>
        <p className="mt-1 max-w-[200px] text-xs text-slate-400">{t("tipAssetClass")}</p>
      </div>
    );
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{t("assetClassDistribution")}</h3>
      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">{t("noData")}</p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-[210px] w-full sm:w-1/2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={withPct} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={64} outerRadius={92} paddingAngle={2} stroke="none">
                  {withPct.map((_, i) => (<Cell key={i} fill={PALETTE[i % PALETTE.length]} />))}
                </Pie>
                <Tooltip content={tip} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
              <span className="text-2xl font-bold tabular-nums text-slate-900">{pctText(largest)}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400">{t("total")}</span>
            </div>
          </div>
          <ul className="w-full space-y-2 sm:w-1/2">
            {withPct.map((d, i) => (
              <li key={d.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                  {localize(lang, d.name)} <span className="text-slate-400">({pctText(d.pct)})</span>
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
