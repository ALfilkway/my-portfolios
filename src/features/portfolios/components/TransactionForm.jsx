// TransactionForm.jsx — add a buy/sell transaction with ticker autofetch +
// an explicit Verify step (✅ Valid / ❌ Not found) against the live quote
// function before saving. Bilingual.
import React, { useCallback, useRef, useState } from "react";
import { ASSET_TYPES } from "../data/seed";
import { fetchQuote } from "../services/quoteService";
import { makeT } from "../utils/i18n";

const EMPTY = {
  portfolioId: "", assetType: "Equity", ticker: "", assetName: "", side: "BUY",
  purchaseDate: new Date().toISOString().slice(0, 10), quantity: "", purchasePrice: "",
  currency: "", fxRate: "1", fees: "0",
};

// Exchange-suffix → trading currency, so the form pre-selects the right currency
// for regional tickers (e.g. NBK.KW -> KWD) before the live lookup resolves.
const SUFFIX_CCY = {
  ".KW": "KWD", ".SR": "SAR", ".QA": "QAR", ".AD": "AED", ".DU": "AED",
  ".L": "GBP", ".T": "JPY", ".HK": "HKD", ".SW": "CHF", ".SS": "CNY", ".SZ": "CNY",
};
function ccyForTicker(ticker) {
  const u = (ticker || "").toUpperCase();
  for (const [suf, c] of Object.entries(SUFFIX_CCY)) if (u.endsWith(suf)) return c;
  return null;
}

export default function TransactionForm({ portfolios, onAdd, lang = "en" }) {
  const t = makeT(lang);
  const [form, setForm] = useState({ ...EMPTY, portfolioId: portfolios[0]?.id || "", currency: portfolios[0]?.baseCurrency || "" });
  const [lookup, setLookup] = useState({ state: "idle", msg: "" });
  const [errs, setErrs] = useState({});
  const debounceRef = useRef(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onPortfolioChange = (id) => {
    const base = portfolios.find((p) => p.id === id)?.baseCurrency;
    setForm((f) => ({ ...f, portfolioId: id, currency: ccyForTicker(f.ticker) || base || f.currency }));
  };

  const runLookup = useCallback(async (ticker) => {
    if (!ticker) return;
    setLookup({ state: "loading", msg: t("lookingUp") });
    const { quote, error } = await fetchQuote(ticker.toUpperCase());
    if (quote) {
      setForm((f) => ({
        ...f,
        assetName: f.assetName || quote.name || "",
        currency: quote.currency || f.currency,
        purchasePrice: f.purchasePrice || (quote.price != null ? String(quote.price) : ""),
      }));
      setLookup({ state: "ok", msg: `${quote.name || ticker} · ${quote.currency || "?"} ${quote.price != null ? quote.price : ""}` });
    } else {
      setLookup({ state: "error", msg: error === "not_found" ? t("tickerNotFound") : t("lookupFailed") });
    }
  }, [t]);

  const onTickerChange = (v) => {
    const sym = v.toUpperCase();
    const sufCcy = ccyForTicker(sym);
    setForm((f) => (sufCcy ? { ...f, ticker: sym, currency: sufCcy } : { ...f, ticker: sym }));
    setLookup({ state: "idle", msg: "" });
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runLookup(v), 600);
  };

  const validate = () => {
    const e = {};
    if (!form.portfolioId) e.portfolioId = "1";
    if (!form.ticker.trim()) e.ticker = "1";
    if (!(Number(form.quantity) > 0)) e.quantity = "1";
    if (!(Number(form.purchasePrice) >= 0)) e.purchasePrice = "1";
    if (!(Number(form.fxRate) > 0)) e.fxRate = "1";
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const base = portfolios.find((p) => p.id === form.portfolioId)?.baseCurrency;
    onAdd({
      portfolioId: form.portfolioId,
      assetType: form.assetType,
      ticker: form.ticker.trim().toUpperCase(),
      assetName: form.assetName.trim() || form.ticker.trim().toUpperCase(),
      side: form.side,
      purchaseDate: form.purchaseDate,
      quantity: Number(form.quantity),
      purchasePrice: Number(form.purchasePrice),
      currency: form.currency || base || "USD",
      fxRate: Number(form.fxRate),
      fees: Number(form.fees) || 0,
    });
    setForm({ ...EMPTY, portfolioId: form.portfolioId, assetType: form.assetType });
    setLookup({ state: "idle", msg: "" });
  };

  const field = "w-full rounded-lg border px-3 py-1.5 text-sm focus:outline-none focus:border-violet-400";
  const errClass = (k) => (errs[k] ? "border-red-400" : "border-slate-200");
  const Label = ({ children }) => <label className="mb-1 block text-xs font-medium text-slate-500">{children}</label>;

  // Verify-ticker badge: validates the symbol against the live quote function
  // before the user commits the transaction. Graceful for unknown/Gulf tickers.
  const VerifyBadge = () => {
    if (lookup.state === "loading")
      return <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">⏳ {t("lookingUp")}</span>;
    if (lookup.state === "ok")
      return <span className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold text-emerald-700">✅ {t("verifyValid")}</span>;
    if (lookup.state === "error")
      return <span className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold text-red-600">❌ {t("verifyNotFound")}</span>;
    return null;
  };

  return (
    <form onSubmit={submit} className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-3 text-sm font-semibold text-slate-700">{t("addTransaction")}</h3>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <Label>{t("portfolio")}</Label>
          <select value={form.portfolioId} onChange={(e) => onPortfolioChange(e.target.value)} className={`${field} ${errClass("portfolioId")}`}>
            <option value="">{t("selectEllipsis")}</option>
            {portfolios.map((p) => (<option key={p.id} value={p.id}>{p.name} ({p.baseCurrency})</option>))}
          </select>
        </div>
        <div>
          <Label>{t("assetType")}</Label>
          <select value={form.assetType} onChange={(e) => set("assetType", e.target.value)} className={`${field} border-slate-200`}>
            {ASSET_TYPES.map((ty) => (<option key={ty} value={ty}>{ty}</option>))}
          </select>
        </div>
        <div>
          <Label>{t("side")}</Label>
          <select value={form.side} onChange={(e) => set("side", e.target.value)} className={`${field} border-slate-200`}>
            <option value="BUY">{t("sideBuy")}</option>
            <option value="SELL">{t("sideSell")}</option>
          </select>
        </div>
        <div>
          <Label>{t("ticker")}</Label>
          <div className="flex gap-1">
            <input value={form.ticker} onChange={(e) => onTickerChange(e.target.value)} placeholder="AAPL, KFH.KW" className={`${field} ${errClass("ticker")} flex-1`} />
            <button type="button" onClick={() => runLookup(form.ticker)} disabled={!form.ticker.trim() || lookup.state === "loading"}
              className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">
              {t("verifyTicker")}
            </button>
          </div>
          <VerifyBadge />
        </div>
        <div className="col-span-2">
          <Label>{t("assetName")} {lookup.msg && <span className="text-slate-400">· {lookup.msg}</span>}</Label>
          <input value={form.assetName} onChange={(e) => set("assetName", e.target.value)} placeholder={t("autoFilled")} className={`${field} border-slate-200`} />
        </div>
        <div>
          <Label>{t("date")}</Label>
          <input type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} className={`${field} border-slate-200`} />
        </div>
        <div>
          <Label>{t("quantity")}</Label>
          <input type="number" step="any" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} className={`${field} ${errClass("quantity")}`} />
        </div>
        <div>
          <Label>{t("price")}</Label>
          <input type="number" step="any" value={form.purchasePrice} onChange={(e) => set("purchasePrice", e.target.value)} className={`${field} ${errClass("purchasePrice")}`} />
        </div>
        <div>
          <Label>{t("currency")}</Label>
          <input value={form.currency} onChange={(e) => set("currency", e.target.value.toUpperCase())} placeholder="USD" className={`${field} border-slate-200`} />
        </div>
        <div>
          <Label>{t("fxToBase")}</Label>
          <input type="number" step="any" value={form.fxRate} onChange={(e) => set("fxRate", e.target.value)} className={`${field} ${errClass("fxRate")}`} />
        </div>
        <div>
          <Label>{t("fees")}</Label>
          <input type="number" step="any" value={form.fees} onChange={(e) => set("fees", e.target.value)} className={`${field} border-slate-200`} />
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button type="submit" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700">
          {t("addTransaction")}
        </button>
      </div>
    </form>
  );
}
