// CompareWidget.jsx — portfolio return vs. major indices. Bilingual.
import React from "react";
import { BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer, Tooltip, ReferenceLine, LabelList } from "recharts";
import { formatPercent } from "../../utils/format";
import { makeT } from "../../utils/i18n";

export default function CompareWidget({ rows, lang = "en" }) {
  const t = makeT(lang);
  const tip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow">
        <p className="font-medium text-slate-900">{d.name}</p>
        <p className="tabular-nums text-slate-600">{formatPercent(d.returnPct)} {t("return")}</p>
        {d.yieldPct != null && <p className="tabular-nums text-slate-500">{formatPercent(d.yieldPct)} {t("yield")}</p>}
        <p className="mt-1 max-w-[200px] text-xs text-slate-400">{t("tipCompare")}</p>
      </div>
    );
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{t("compareTitle")}</h3>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={rows} margin={{ left: 4, right: 8, top: 16, bottom: 4 }}>
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={40} unit="%" />
          <Tooltip cursor={{ fill: "#f8fafc" }} content={tip} />
          <ReferenceLine y={0} stroke="#cbd5e1" />
          <Bar dataKey="returnPct" radius={[4, 4, 0, 0]}>
            {rows.map((r, i) => (<Cell key={i} fill={r.isPortfolio ? "#8b5cf6" : r.returnPct >= 0 ? "#86efac" : "#fca5a5"} />))}
            <LabelList dataKey="returnPct" position="top" formatter={(v) => formatPercent(v)} style={{ fontSize: 11, fill: "#475569" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      {(() => {
        const me = rows.find((r) => r.isPortfolio);
        const bench = rows.find((r) => !r.isPortfolio);
        if (!me || !bench) return null;
        const d = me.returnPct - bench.returnPct;
        const ad = Math.abs(d).toFixed(2);
        const key = d > 0.5 ? "footCompareAhead" : d < -0.5 ? "footCompareBehind" : "footCompareInline";
        return <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-400">{t(key, { name: bench.name, d: ad })}</p>;
      })()}
    </div>
  );
}
