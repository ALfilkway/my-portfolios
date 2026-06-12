// SectorAllocation.jsx — horizontal sector-exposure bars. Percentages render
// INSIDE each bar (right-aligned, white); bars under 5% move their label OUTSIDE
// to the right in muted gray (clipping guard). Bilingual.
import React from "react";
import { BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer, Tooltip, LabelList } from "recharts";
import { formatCurrency } from "../../utils/format";
import { makeT, localize } from "../../utils/i18n";

const PALETTE = ["#8b5cf6", "#16a34a", "#f59e0b", "#db2777", "#7c3aed", "#0891b2", "#dc2626", "#65a30d", "#9333ea", "#0d9488"];

export default function SectorAllocation({ data, currency, loading, lang = "en" }) {
  const t = makeT(lang);

  const tip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;
    return (
      <div className="rounded-xl border border-slate-100 bg-white px-3 py-2 text-sm shadow-soft">
        <p className="font-medium text-slate-900">{localize(lang, d.name)}</p>
        <p className="text-slate-600 tabular-nums">{formatCurrency(d.value, currency)} · {d.pct}%</p>
        <p className="mt-1 max-w-[200px] text-xs text-slate-400">{t("tipSector")}</p>
      </div>
    );
  };

  // Inside (white, right-aligned) for >= 5% bars; outside (muted gray) when < 5%
  // or when the rendered bar is too narrow to hold the label without clipping.
  const renderPctLabel = (props) => {
    const { x, y, width, height, value } = props;
    if (value == null) return null;
    const inside = value >= 5 && width > 34; // <5% (or too narrow) -> outside-right, muted
    const tx = inside ? x + width - 8 : x + width + 6;
    return (
      <text
        x={tx}
        y={y + height / 2}
        dy="0.35em"
        textAnchor={inside ? "end" : "start"}
        fontSize={11}
        fontWeight={600}
        fill={inside ? "#ffffff" : "#94a3b8"}
      >
        {Math.round(value)}%
      </text>
    );
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("sectorAllocation")}</h3>
        {loading && <span className="text-xs text-slate-400">{t("loadingSectors")}</span>}
      </div>
      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">{t("noSectorData")}</p>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(160, data.length * 40)}>
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 44, top: 4, bottom: 4 }}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis type="category" dataKey="name" width={116} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} tickFormatter={(v) => localize(lang, v)} />
            <Tooltip cursor={{ fill: "#f6f5f8" }} content={tip} />
            <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20}>
              {data.map((_, i) => (<Cell key={i} fill={PALETTE[i % PALETTE.length]} />))}
              <LabelList dataKey="pct" content={renderPctLabel} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
