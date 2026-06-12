// InvestmentsTable.jsx — sortable + filterable holdings matrix with inline CRUD:
// editable Avg Cost (manual override), ± quantity nudges, and per-row delete.
// Bilingual. Estimated rows show a real market-price warning, never a mirrored cost.
// Condensed "financial terminal" typography with aligned Grade + 7D sparkline columns.
import React, { useEffect, useMemo, useState } from "react";
import { formatCurrency, formatNumber, formatPercent, pnlClass } from "../utils/format";
import { makeT, localize, localizeName } from "../utils/i18n";
import StockHealthGrade from "./analytics/StockHealthGrade";
import Sparkline from "./analytics/Sparkline";

const COLUMNS = [
  { key: "ticker", labelKey: "colTicker", align: "left", sortable: true },
  { key: "name", labelKey: "colName", align: "left", sortable: true },
  { key: "broker", labelKey: "colBroker", align: "left", sortable: true },
  { key: "assetType", labelKey: "colType", align: "left", sortable: true },
  { key: "grade", labelKey: "colGrade", align: "center", sortable: false },
  { key: "quantity", labelKey: "colQty", align: "right", sortable: true },
  { key: "avgCostAsset", labelKey: "colAvgCost", align: "right", sortable: true },
  { key: "currentPriceAsset", labelKey: "colPrice", align: "right", sortable: true },
  { key: "trend", labelKey: "colTrend", align: "center", sortable: false },
  { key: "marketValueBase", labelKey: "colValue", align: "right", sortable: true },
  { key: "unrealizedBase", labelKey: "colPnl", align: "right", sortable: true },
];

// Editable average-cost field — commits on Enter or blur, clears override if emptied.
function AvgCostCell({ r, onAvgCostChange, overridden, t }) {
  const [val, setVal] = useState(String(r.avgCostAsset ?? ""));
  useEffect(() => {
    setVal(String(r.avgCostAsset ?? ""));
  }, [r.avgCostAsset]);
  const commit = () => {
    const raw = val.trim();
    if (raw === String(r.avgCostAsset)) return;
    onAvgCostChange?.(r, raw === "" ? "" : Number(raw));
  };
  return (
    <div className="flex items-center justify-end gap-1">
      {overridden && <span title={t("avgCostOverridden")} className="text-amber-500">✎</span>}
      <input
        value={val}
        inputMode="decimal"
        onChange={(e) => setVal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        title={t("colAvgCost")}
        className="w-20 rounded border border-slate-200 px-1.5 py-0.5 text-right text-sm tabular-nums focus:border-violet-400 focus:outline-none"
      />
      <span className="text-[10px] text-slate-400">{r.assetCurrency}</span>
    </div>
  );
}

export default function InvestmentsTable({ rows, baseCurrency, lang = "en", onDelete, onAdjust, onAvgCostChange, overrides = {}, fundamentals = {} }) {
  const t = makeT(lang);
  const [sort, setSort] = useState({ key: "marketValueBase", dir: "desc" });
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [brokerFilter, setBrokerFilter] = useState("All");

  const types = useMemo(() => ["All", ...new Set(rows.map((r) => r.assetType))], [rows]);
  const brokers = useMemo(() => ["All", ...new Set(rows.map((r) => r.broker))], [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (typeFilter !== "All" && r.assetType !== typeFilter) return false;
      if (brokerFilter !== "All" && r.broker !== brokerFilter) return false;
      if (q && !`${r.ticker} ${r.name}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const { key, dir } = sort;
    out = [...out].sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      let cmp;
      if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
      else cmp = String(av ?? "").localeCompare(String(bv ?? ""));
      return dir === "asc" ? cmp : -cmp;
    });
    return out;
  }, [rows, query, typeFilter, brokerFilter, sort]);

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }));

  const QtyCell = ({ r }) => {
    const step = r.quantity % 1 !== 0 || r.quantity < 1 ? 0.01 : 1;
    const qtyText = formatNumber(r.quantity, r.quantity % 1 === 0 ? 0 : 4);
    return (
      <div className="flex items-center justify-end gap-1">
        <button type="button" title={t("decreaseQty")} onClick={() => onAdjust?.(r, -step)}
          className="flex h-5 w-5 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600">−</button>
        <span className="min-w-[3.5rem] text-right tabular-nums">{qtyText}</span>
        <button type="button" title={t("increaseQty")} onClick={() => onAdjust?.(r, step)}
          className="flex h-5 w-5 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600">+</button>
      </div>
    );
  };

  const cell = (r, col) => {
    switch (col.key) {
      case "ticker":
        return <span className="inline-block min-w-[80px] font-semibold text-slate-900">{r.ticker}</span>;
      case "name":
        return <span className="inline-block min-w-[200px] text-slate-700">{localizeName(lang, r.ticker, r.name)}</span>;
      case "assetType":
        return localize(lang, r.assetType);
      case "quantity":
        return <QtyCell r={r} />;
      case "avgCostAsset":
        return (
          <AvgCostCell
            r={r}
            t={t}
            onAvgCostChange={onAvgCostChange}
            overridden={overrides[`${r.portfolioId}:${r.ticker}`] != null}
          />
        );
      case "grade":
        return (
          <div className="flex justify-center">
            <StockHealthGrade fund={fundamentals[r.ticker]} spark={r.spark} lang={lang} />
          </div>
        );
      case "trend":
        return (
          <div className="flex justify-center">
            <Sparkline data={r.spark} lang={lang} />
          </div>
        );
      case "currentPriceAsset":
        return r.priceAvailable ? (
          <div dir="ltr" className="leading-tight">
            <div>{formatCurrency(r.currentPriceAsset, r.assetCurrency)}</div>
            {r.extendedPrice != null && (
              <div className="text-[10px] font-normal text-slate-400">
                {r.extendedLabel === "pre" ? "Pre" : "Post"} {formatCurrency(r.extendedPrice, r.assetCurrency)}
              </div>
            )}
          </div>
        ) : (
          <span className="text-slate-300" title={t("marketPriceUnavailable")}>—</span>
        );
      case "marketValueBase":
        return (
          <span dir="ltr" className={`inline-block ${r.estimated ? "text-amber-600" : ""}`} title={r.estimated ? t("marketPriceUnavailable") : undefined}>
            {formatCurrency(r.marketValueBase, baseCurrency)}
            {r.estimated && <span className="ml-1 text-[10px] text-amber-500">{t("estimatedAbbr")}</span>}
          </span>
        );
      case "unrealizedBase":
        return (
          <span dir="ltr" className={`inline-block ${pnlClass(r.unrealizedBase)}`}>
            {formatCurrency(r.unrealizedBase, baseCurrency)}
            <span className="ml-1 text-xs">({formatPercent(r.unrealizedPct)})</span>
          </span>
        );
      default:
        return r[col.key];
    }
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white shadow-soft">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
        <span className="mr-1 text-sm font-semibold text-slate-700">{t("investments")}</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="min-w-[180px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-violet-400 focus:outline-none"
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
          {types.map((v) => (<option key={v} value={v}>{v === "All" ? t("all") : localize(lang, v)}</option>))}
        </select>
        <select value={brokerFilter} onChange={(e) => setBrokerFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-3 text-sm">
          {brokers.map((v) => (<option key={v} value={v}>{v === "All" ? t("all") : v}</option>))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-b-[2rem]">
        <table className="w-full min-w-[1200px] whitespace-nowrap text-[13px] tabular-nums tracking-tight [font-feature-settings:'tnum']">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && toggleSort(col.key)}
                  className={`px-3 py-3 ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"} ${col.sortable ? "cursor-pointer select-none hover:text-slate-700" : ""}`}
                >
                  {t(col.labelKey)}
                  {sort.key === col.key && <span className="ml-1">{sort.dir === "asc" ? "▲" : "▼"}</span>}
                </th>
              ))}
              <th className="px-3 py-3 text-center">{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={COLUMNS.length + 1} className="py-8 text-center text-slate-400">{t("noMatch")}</td></tr>
            ) : (
              filtered.map((r, i) => (
                <tr key={`${r.broker}:${r.ticker}`} className={`${i % 2 === 1 ? "bg-violet-50/30" : "bg-white"} transition hover:bg-violet-50/60`}>
                  {COLUMNS.map((col) => (
                    <td key={col.key} className={`px-3 py-3 tabular-nums ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"}`}>
                      {cell(r, col)}
                    </td>
                  ))}
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      title={t("deleteAsset")}
                      aria-label={t("deleteAsset")}
                      onClick={() => onDelete?.(r)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
