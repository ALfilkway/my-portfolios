// PortfolioHealthScore.jsx — diversification score as a radial gauge + grade. Bilingual.
import React from "react";
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from "recharts";
import { makeT } from "../../utils/i18n";

const GRADE_COLOR = { A: "#16a34a", B: "#65a30d", C: "#f59e0b", D: "#ea580c", E: "#dc2626", "—": "#94a3b8" };

export default function PortfolioHealthScore({ diversification, lang = "en" }) {
  const t = makeT(lang);
  const { score = 0, grade = "—", effectiveN = 0, maxHoldingPct = 0, maxSectorPct = 0, assetTypes = 0 } = diversification || {};
  const color = GRADE_COLOR[grade] || "#8b5cf6";
  const data = [{ name: "score", value: score, fill: color }];
  const factors = [
    { label: t("effectiveHoldings"), value: effectiveN },
    { label: t("largestPosition"), value: `${maxHoldingPct}%` },
    { label: t("largestSector"), value: `${maxSectorPct}%` },
    { label: t("assetClasses"), value: assetTypes },
  ];

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-2 text-sm font-semibold text-slate-700">{t("healthTitle")}</h3>
      <div className="flex items-center gap-4">
        <div className="relative h-[130px] w-[130px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart innerRadius="72%" outerRadius="100%" data={data} startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar background={{ fill: "#f1f5f9" }} dataKey="value" cornerRadius={8} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold tabular-nums text-slate-900">{score}</span>
            <span className="text-xs font-semibold" style={{ color }}>{t("grade")} {grade}</span>
          </div>
        </div>
        <dl className="flex-1 space-y-1.5">
          {factors.map((f) => (
            <div key={f.label} className="flex items-center justify-between text-sm">
              <dt className="text-slate-500">{f.label}</dt>
              <dd className="tabular-nums font-medium text-slate-800">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">{t("healthNote")}</p>
    </div>
  );
}
