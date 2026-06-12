// PortfolioManager.jsx — modal to Create / Edit / Delete portfolios.
// Each portfolio carries { id, name, baseCurrency, description }. CRUD is wired
// to usePortfolioData (addPortfolio/updatePortfolio/removePortfolio), which
// persists the custom list to localStorage. Bilingual + RTL aware.
import React, { useState } from "react";
import { BASE_CURRENCIES } from "../data/seed";
import { makeT, isRTL } from "../utils/i18n";

const EMPTY = { name: "", baseCurrency: "USD", description: "" };

export default function PortfolioManager({ portfolios, onAdd, onUpdate, onRemove, onClose, lang = "en" }) {
  const t = makeT(lang);
  const rtl = isRTL(lang);
  const [editingId, setEditingId] = useState(null); // null = not editing; "" = creating
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState("");

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const startCreate = () => { setEditingId(""); setForm(EMPTY); setErr(""); };
  const startEdit = (p) => { setEditingId(p.id); setForm({ name: p.name, baseCurrency: p.baseCurrency, description: p.description || "" }); setErr(""); };
  const cancel = () => { setEditingId(null); setForm(EMPTY); setErr(""); };

  const save = () => {
    const name = form.name.trim();
    if (!name) { setErr(t("pmNameRequired")); return; }
    const payload = { name, baseCurrency: form.baseCurrency, description: form.description.trim() };
    if (editingId) onUpdate(editingId, payload);
    else onAdd(payload);
    cancel();
  };

  const remove = (p) => {
    const msg = `${t("pmConfirmDelete")} "${p.name}"? ${t("pmDeleteWarn")}`;
    if (typeof window !== "undefined" && !window.confirm(msg)) return;
    onRemove(p.id);
    if (editingId === p.id) cancel();
  };

  const field = "w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-violet-400 focus:outline-none";
  const editing = editingId !== null;

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-slate-100 bg-white shadow-soft-lg">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
          <h3 className="text-base font-semibold text-slate-800">{t("managePortfolios")}</h3>
          <button onClick={onClose} aria-label={t("close")} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">✕</button>
        </div>

        <div className="p-4">
          <ul className="divide-y divide-slate-100">
            {portfolios.length === 0 && (
              <li className="py-6 text-center text-sm text-slate-400">{t("pmEmpty")}</li>
            )}
            {portfolios.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                  <p className="truncate text-xs text-slate-400">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">{p.baseCurrency}</span>
                    {p.description ? ` · ${p.description}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button onClick={() => startEdit(p)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">{t("pmEdit")}</button>
                  <button onClick={() => remove(p)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-red-500 hover:border-red-200 hover:bg-red-50">{t("pmDelete")}</button>
                </div>
              </li>
            ))}
          </ul>

          {!editing ? (
            <button onClick={startCreate} className="mt-3 w-full rounded-lg border border-dashed border-violet-300 bg-violet-50/50 px-3 py-2 text-sm font-semibold text-violet-600 hover:bg-violet-50">
              + {t("pmCreate")}
            </button>
          ) : (
            <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{editingId ? t("pmEditTitle") : t("pmCreate")}</p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">{t("pmName")}</label>
                <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("pmNamePlaceholder")} className={field} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">{t("pmBaseCurrency")}</label>
                <select value={form.baseCurrency} onChange={(e) => set("baseCurrency", e.target.value)} className={field}>
                  {BASE_CURRENCIES.map((c) => (<option key={c} value={c}>{c}</option>))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">{t("pmDescription")}</label>
                <input value={form.description} onChange={(e) => set("description", e.target.value)} placeholder={t("pmDescriptionPlaceholder")} className={field} />
              </div>
              {err && <p className="text-xs text-red-500">{err}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={cancel} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white">{t("pmCancel")}</button>
                <button onClick={save} className="rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-violet-700">{t("pmSave")}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
