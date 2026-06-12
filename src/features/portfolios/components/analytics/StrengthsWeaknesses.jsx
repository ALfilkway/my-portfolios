// StrengthsWeaknesses.jsx — dynamically derived strengths/risks. Items are
// { key, vars } translation tokens resolved here for full EN/AR support.
import React from "react";
import { makeT, localize } from "../../utils/i18n";

function List({ title, items, tone, t, lang }) {
  const pos = tone === "strength";
  return (
    <div>
      <h4 className={`mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${pos ? "text-emerald-700" : "text-red-700"}`}>
        <span className={`inline-block h-2 w-2 rounded-full ${pos ? "bg-emerald-500" : "bg-red-500"}`} />
        {title}
      </h4>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
            <span className={`mt-0.5 shrink-0 ${pos ? "text-emerald-500" : "text-red-500"}`}>{pos ? "✓" : "!"}</span>
            <span>{t(it.key, it.vars && it.vars.sector ? { ...it.vars, sector: localize(lang, it.vars.sector) } : it.vars)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function StrengthsWeaknesses({ strengths, risks, lang = "en" }) {
  const t = makeT(lang);
  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-3 text-sm font-semibold text-slate-700">{t("strengthsWeaknesses")}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <List title={t("strengths")} items={strengths} tone="strength" t={t} lang={lang} />
        <List title={t("risks")} items={risks} tone="risk" t={t} lang={lang} />
      </div>
    </div>
  );
}
