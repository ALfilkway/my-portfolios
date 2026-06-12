// Sparkline.jsx — tiny inline 7-day trend line (pure SVG, no deps).
// Color is dynamic: GREEN when the last close ≥ the first close, RED when lower.
// Hint wrapper shows the 7-day change on hover (desktop) and tap (mobile).
import React from "react";
import { makeT } from "../../utils/i18n";
import Hint from "./Hint";

export default function Sparkline({ data, width = 64, height = 20, stroke, lang = "en" }) {
  const t = makeT(lang);
  if (!Array.isArray(data) || data.length < 2) {
    return <span className="text-slate-300">—</span>;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const stepX = width / (data.length - 1);
  const pts = data
    .map((v, i) => `${(i * stepX).toFixed(1)},${(height - ((v - min) / span) * height).toFixed(1)}`)
    .join(" ");
  const first = data[0];
  const last = data[data.length - 1];
  const up = last >= first;                       // dynamic: gain = green, loss = red
  const color = stroke || (up ? "#34d399" : "#fb7185"); // soft emerald / rose
  const changePct = first ? ((last - first) / first) * 100 : 0;
  const sign = changePct > 0 ? "+" : "";
  const label = t("tip7d", { pct: `${sign}${changePct.toFixed(2)}%` });

  return (
    <Hint label={label}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block">
        <polyline points={pts} fill="none" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Hint>
  );
}
