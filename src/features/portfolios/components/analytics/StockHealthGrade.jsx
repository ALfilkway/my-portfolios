// StockHealthGrade.jsx — letter grade (A–F) badge. Uses the fundamental health
// grade (P/E + ROE) when available; otherwise falls back to a TECHNICAL MOMENTUM
// grade from the 7-day sparkline so every ticker (Gulf, crypto) shows a letter.
// Momentum grades carry a subtle inset ring + a distinct hover explanation.
import React from "react";
import { resolveStockGrade, GRADE_COLORS } from "../../utils/grades";
import { makeT } from "../../utils/i18n";
import Hint from "./Hint";

const QUALITY = { A: "qStrong", B: "qGood", C: "qFair", D: "qWeak", F: "qPoor" };

export default function StockHealthGrade({ fund, spark, lang = "en" }) {
  const t = makeT(lang);
  const g = resolveStockGrade(fund || {}, spark);
  if (g.overall === "—") return <span className="text-xs text-slate-300">—</span>;

  const color = GRADE_COLORS[g.overall] || "#94a3b8";
  const momentum = g.source === "momentum";

  let title;
  if (momentum) {
    const sign = g.chg > 0 ? "+" : "";
    title = `${t("gradeTechnical")} · ${t("tipMomentum", { pct: `${sign}${g.chg}%` })}`;
  } else {
    title =
      `${t("gradeFundamental")} · ` +
      t("tipGrade", { g: g.overall, q: t(QUALITY[g.overall] || "qFair"), v: g.valuation, p: g.profitability }) +
      (g.pe != null && isFinite(g.pe) ? ` · P/E ${g.pe.toFixed(1)}` : "") +
      (g.roe != null ? ` · ROE ${(g.roe * 100).toFixed(0)}%` : "");
  }

  return (
    <Hint label={title}>
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white ${momentum ? "ring-1 ring-inset ring-white/50" : ""}`}
        style={{ backgroundColor: color }}
      >
        {g.overall}
      </span>
    </Hint>
  );
}
