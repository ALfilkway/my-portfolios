// DividendSafetyBadge.jsx — compact "Dividend Safety" chip next to the yield.
// Renders nothing when the holding pays no dividend. Hint wrapper makes the
// explanation tap-friendly on mobile as well as hover on desktop.
import React from "react";
import { dividendSafety } from "../../utils/grades";
import { makeT } from "../../utils/i18n";
import Hint from "./Hint";

const TONE = {
  safe: "bg-emerald-50 text-emerald-700",
  moderate: "bg-amber-50 text-amber-700",
  risk: "bg-red-50 text-red-700",
};

export default function DividendSafetyBadge({ fund, yieldFraction, lang = "en" }) {
  const t = makeT(lang);
  const d = dividendSafety(fund || {}, yieldFraction);
  if (!d) return null;
  const label = d.tone === "safe" ? t("divSafe") : d.tone === "moderate" ? t("divModerate") : t("divRisk");
  return (
    <Hint label={t("tipDivSafety", { score: d.score })}>
      <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${TONE[d.tone]}`}>
        {label} · {d.score}
      </span>
    </Hint>
  );
}
