// MyPortfolios.jsx — dashboard container. Wires data + live quotes + fundamentals
// into metrics, charts, heatmap, rebalancing, and an advanced analytics suite.
// Bilingual (EN/AR) with an RTL-aware layout.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePortfolioData } from "./hooks/usePortfolioData";
import { useQuotes } from "./hooks/useQuotes";
import { useFundamentals } from "./hooks/useFundamentals";
import {
  computePortfolio,
  allocationByAssetType,
  allocationByPortfolio,
  benchmarkComparison,
  computeRebalance,
  sectorAllocation,
  dividendCalendar,
  diversificationScore,
  analystConsensus,
  strengthsWeaknesses,
  convertResultToCurrency,
  resolveFxRate,
  uniqueTickers,
  round,
} from "./utils/finance";
import { makeT, isRTL } from "./utils/i18n";
import { setPrivacyMode } from "./utils/format";
import { exportToExcel } from "./utils/excelExport";
import { BASE_CURRENCIES } from "./data/seed";
import PortfolioManager from "./components/PortfolioManager";
import MetricsSummary from "./components/MetricsSummary";
import AllocationCharts from "./components/AllocationCharts";
import InvestmentsTable from "./components/InvestmentsTable";
import TransactionForm from "./components/TransactionForm";
import DividendTracker from "./components/DividendTracker";
import BenchmarkComparison from "./components/BenchmarkComparison";
import PortfolioHeatmap from "./components/PortfolioHeatmap";
import RebalancingAlerts from "./components/RebalancingAlerts";
import AssetClassDonut from "./components/analytics/AssetClassDonut";
import SectorAllocation from "./components/analytics/SectorAllocation";
import IncomeCalendar from "./components/analytics/IncomeCalendar";
import IncomeGoalProgress from "./components/analytics/IncomeGoalProgress";
import PortfolioHealthScore from "./components/analytics/PortfolioHealthScore";
import CompareWidget from "./components/analytics/CompareWidget";
import AnalystConsensus from "./components/analytics/AnalystConsensus";
import AnalystSentimentGauge from "./components/analytics/AnalystSentimentGauge";
import StrengthsWeaknesses from "./components/analytics/StrengthsWeaknesses";

const AUTO_OPTIONS = [
  { key: "off", ms: 0 },
  { key: "30s", ms: 30000 },
  { key: "1m", ms: 60000 },
  { key: "5m", ms: 300000 },
];

function mergeTotals(results) {
  const acc = { valueBase: 0, costBase: 0, unrealizedBase: 0, dayChangeBase: 0, annualDividendBase: 0, realizedBase: 0 };
  for (const r of results) for (const k of Object.keys(acc)) acc[k] += r.totals[k];
  const unrealizedPct = acc.costBase > 0 ? (acc.unrealizedBase / acc.costBase) * 100 : 0;
  const prev = acc.valueBase - acc.dayChangeBase;
  const dayChangePct = prev > 0 ? (acc.dayChangeBase / prev) * 100 : 0;
  const dividendYieldPct = acc.valueBase > 0 ? (acc.annualDividendBase / acc.valueBase) * 100 : 0;
  return {
    valueBase: round(acc.valueBase, 2),
    costBase: round(acc.costBase, 2),
    unrealizedBase: round(acc.unrealizedBase, 2),
    unrealizedPct: round(unrealizedPct, 2),
    dayChangeBase: round(acc.dayChangeBase, 2),
    dayChangePct: round(dayChangePct, 2),
    annualDividendBase: round(acc.annualDividendBase, 2),
    realizedBase: round(acc.realizedBase, 2),
    dividendYieldPct: round(dividendYieldPct, 2),
  };
}

function attachBroker(holdings, portfolioId, portfolios) {
  const name = portfolios.find((p) => p.id === portfolioId)?.name || portfolioId;
  return holdings.map((h) => ({ ...h, broker: name, portfolioId }));
}

function indexReturn(q) {
  if (!q) return null;
  if (q.changePercent != null) return round(q.changePercent, 2);
  if (q.previousClose) return round(((q.price - q.previousClose) / q.previousClose) * 100, 2);
  return null;
}

export default function MyPortfolios() {
  const data = usePortfolioData();
  const { portfolios, transactions } = data;

  const [lang, setLang] = useState("en");
  const t = makeT(lang);
  const rtl = isRTL(lang);

  const [autoMs, setAutoMs] = useState(0);
  const [selectedId, setSelectedId] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "light";
    return window.localStorage.getItem("myportfolios.theme") || "light";
  });
  const fileRef = useRef(null);

  // Apply privacy synchronously during render so every child's formatCurrency
  // call (read of the module flag) masks/unmasks in lock-step with the toggle.
  setPrivacyMode(privacy);

  // Apply + persist the active theme on <html data-theme> so the CSS variable
  // system re-skins every card, chart, table row, tooltip, and modal instantly.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { window.localStorage.setItem("myportfolios.theme", theme); } catch (e) {}
  }, [theme]);

  const benchmarks = ["SPY", "^KWSE"];
  const { quotes, fxQuotes, benchmarkQuotes, status, errors, lastUpdated, refresh } =
    useQuotes(portfolios, transactions, { autoRefreshMs: autoMs, benchmarks });

  const defaultDisplay = useMemo(() => {
    const counts = {};
    portfolios.forEach((p) => (counts[p.baseCurrency] = (counts[p.baseCurrency] || 0) + 1));
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "USD";
  }, [portfolios]);
  const [displayCcy, setDisplayCcy] = useState(defaultDisplay);

  const results = useMemo(
    () => portfolios.map((p) => computePortfolio(p, transactions, quotes, fxQuotes, data.costOverrides)),
    [portfolios, transactions, quotes, fxQuotes, data.costOverrides]
  );

  const view = useMemo(() => {
    if (selectedId !== "ALL") {
      const r = results.find((x) => x.portfolioId === selectedId);
      if (!r) return { currency: displayCcy, holdings: [], totals: mergeTotals([]), byType: [], byPortfolio: [] };
      return {
        currency: r.baseCurrency,
        holdings: attachBroker(r.holdings, selectedId, portfolios),
        totals: r.totals,
        byType: allocationByAssetType(r.holdings),
        byPortfolio: allocationByPortfolio([r], portfolios),
      };
    }
    const converted = results.map((r) => convertResultToCurrency(r, displayCcy, fxQuotes));
    const allHoldings = converted.flatMap((r) => attachBroker(r.holdings, r.portfolioId, portfolios));
    return {
      currency: displayCcy,
      holdings: allHoldings,
      totals: mergeTotals(converted),
      byType: allocationByAssetType(allHoldings),
      byPortfolio: allocationByPortfolio(converted, portfolios),
    };
  }, [results, selectedId, displayCcy, fxQuotes, portfolios]);

  // Fundamentals key off the stable transaction-derived ticker list (the same
  // source useQuotes uses) so the fetch fires on page load independent of the
  // quotes/view pipeline — Grades + Analyst data hydrate even before prices land.
  const fundSymbols = uniqueTickers(data.tickers); // Set-deduped — no redundant fundamentals calls
  const { fundamentals, status: fundStatus } = useFundamentals(fundSymbols);

  const bench = benchmarkComparison(view.totals.unrealizedPct, benchmarkQuotes.SPY);
  const rebalance = useMemo(() => computeRebalance(view.holdings, data.targets, 5), [view.holdings, data.targets]);

  const sectorAlloc = useMemo(() => sectorAllocation(view.holdings, fundamentals), [view.holdings, fundamentals]);
  const divCalendar = useMemo(() => dividendCalendar(view.holdings, fundamentals), [view.holdings, fundamentals]);
  const diversification = useMemo(() => diversificationScore(view.holdings, sectorAlloc), [view.holdings, sectorAlloc]);
  const consensus = useMemo(() => analystConsensus(view.holdings, fundamentals), [view.holdings, fundamentals]);
  const incomeTargetProgress = data.incomeTarget > 0 ? (view.totals.annualDividendBase / data.incomeTarget) * 100 : 0;
  const sw = useMemo(
    () => strengthsWeaknesses({ totals: view.totals, sectorAlloc, diversification, consensus, holdings: view.holdings, incomeTargetProgress }),
    [view.totals, sectorAlloc, diversification, consensus, view.holdings, incomeTargetProgress]
  );
  const compareRows = useMemo(() => {
    const rows = [{ name: t("myPortfolio"), returnPct: view.totals.unrealizedPct, yieldPct: view.totals.dividendYieldPct, isPortfolio: true }];
    const spy = indexReturn(benchmarkQuotes.SPY);
    const kwse = indexReturn(benchmarkQuotes["^KWSE"]);
    if (spy != null) rows.push({ name: t("sp500"), returnPct: spy, yieldPct: null, isPortfolio: false });
    if (kwse != null) rows.push({ name: t("kuwaitKwse"), returnPct: kwse, yieldPct: null, isPortfolio: false });
    return rows;
  }, [view.totals, benchmarkQuotes, lang]);

  // ---- inline CRUD from the Investments table ----
  const handleDelete = (row) => {
    if (typeof window !== "undefined" && !window.confirm(`${t("deleteAsset")} ${row.ticker}?`)) return;
    data.removeHolding(row.portfolioId, row.ticker);
  };
  const handleAdjust = (row, delta) => {
    data.adjustHolding(
      {
        portfolioId: row.portfolioId,
        ticker: row.ticker,
        assetType: row.assetType,
        assetName: row.name,
        currency: row.assetCurrency,
        fxRate: row.fxToBase,
        price: row.avgCostAsset, // nudge at avg cost keeps cost-averaging stable
      },
      delta
    );
  };
  const handleAvgCostChange = (row, value) => data.setCostOverride(row.portfolioId, row.ticker, value);

  // ---- Excel report (SheetJS) — Summary / Transactions / Current Holdings ----
  const buildExcelReport = () => {
    const nameById = Object.fromEntries(portfolios.map((p) => [p.id, p.name]));
    const summary = results.map((r) => ({
      portfolio: nameById[r.portfolioId] || r.portfolioId,
      baseCurrency: r.baseCurrency,
      value: r.totals.valueBase, cost: r.totals.costBase,
      unrealized: r.totals.unrealizedBase, unrealizedPct: r.totals.unrealizedPct,
      dayChange: r.totals.dayChangeBase, annualDividend: r.totals.annualDividendBase,
    }));
    const gt = mergeTotals(results.map((r) => convertResultToCurrency(r, displayCcy, fxQuotes)));
    const grandTotal = {
      currency: displayCcy, value: gt.valueBase, cost: gt.costBase, unrealized: gt.unrealizedBase,
      unrealizedPct: gt.unrealizedPct, dayChange: gt.dayChangeBase, annualDividend: gt.annualDividendBase,
    };
    const txRows = transactions.map((tx) => {
      const gross = (Number(tx.quantity) || 0) * (Number(tx.purchasePrice) || 0);
      const fees = Number(tx.fees) || 0;
      const total = (tx.side || "BUY").toUpperCase() === "SELL" ? gross - fees : gross + fees;
      return { ticker: tx.ticker, name: tx.assetName || tx.ticker, side: tx.side || "BUY", date: tx.purchaseDate,
        qty: Number(tx.quantity) || 0, price: Number(tx.purchasePrice) || 0, currency: tx.currency, fees, total };
    });
    const holdings = view.holdings.map((h) => ({
      ticker: h.ticker, name: h.name, broker: h.broker, type: h.assetType, qty: h.quantity,
      avgCost: h.avgCostAsset, avgCostCcy: h.assetCurrency,
      price: h.currentPriceAsset, priceCcy: h.assetCurrency,
      value: h.marketValueBase, unrealized: h.unrealizedBase, unrealizedPct: h.unrealizedPct, valueCcy: view.currency,
    }));
    const allocations = (rebalance.rows || []).map((r) => ({
      assetClass: r.assetType, currentPct: r.currentPct, targetPct: r.targetPct, driftPct: r.drift,
    }));
    const labels = {
      summary: t("xlSummary"), transactions: t("xlTransactions"), holdings: t("xlHoldings"), allocations: t("allocByAssetType"),
      portfolio: t("xlPortfolio"), baseCurrency: t("xlBaseCurrency"), marketValue: t("xlMarketValue"), costBasis: t("xlCostBasis"),
      unrealized: t("xlUnrealized"), unrealizedPct: t("xlUnrealizedPct"), dayChange: t("xlDayChange"), annualDividend: t("xlAnnualDividend"),
      grandTotal: t("xlGrandTotal"), ticker: t("xlTicker"), name: t("xlName"), side: t("xlSide"), date: t("xlDate"), qty: t("xlQty"),
      price: t("xlPrice"), currency: t("xlCurrency"), fees: t("xlFees"), total: t("xlTotal"), broker: t("xlBroker"), type: t("colType"),
      avgCost: t("xlAvgCost"), assetClass: t("xlAssetClass"), currentPct: t("xlCurrentPct"), targetPct: t("xlTargetPct"), driftPct: t("xlDriftPct"),
    };
    return { meta: { displayCcy, appTitle: t("appTitle") }, labels, summary, grandTotal, transactions: txRows, holdings, allocations };
  };
  const handleExportExcel = () => {
    exportToExcel(buildExcelReport(), `myportfolios-report-${new Date().toISOString().slice(0, 10)}.xlsx`)
      .catch((e) => { if (typeof window !== "undefined") window.alert("Excel export failed: " + e.message); });
    setExportOpen(false);
  };
  const handleExportJson = () => { data.exportData(); setExportOpen(false); };

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      data.importData(await file.text());
    } catch (err) {
      alert("Import failed: " + err.message);
    }
    e.target.value = "";
  };

  const usedCurrencies = useMemo(
    () => [...new Set([...portfolios.map((p) => p.baseCurrency), ...BASE_CURRENCIES])],
    [portfolios]
  );

  const LangToggle = () => (
    <div className="flex overflow-hidden rounded-full border border-slate-200 bg-white text-sm font-semibold">
      {["en", "ar"].map((L) => (
        <button
          key={L}
          onClick={() => setLang(L)}
          className={`px-2.5 py-1.5 transition ${lang === L ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
        >
          {L.toUpperCase()}
        </button>
      ))}
    </div>
  );

  // Live-state, derived strictly from a successful fetch that produced real
  // prices. There is no mock/demo mode — this simply reflects whether live
  // quotes hydrated the holdings on the last refresh.
  const livePriceCount = view.holdings.filter((h) => h.priceAvailable).length;
  const isLive = status === "success" && livePriceCount > 0;

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="mx-auto max-w-[1500px] space-y-4 px-4 py-4 sm:px-8 sm:py-5">
      <div className="sticky top-0 z-20 -mx-4 mb-1 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-canvas/80 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-canvas/70 sm:-mx-8 sm:px-8">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t("appTitle")}</h1>
          <p className="text-xs text-slate-500">
            {status === "loading" ? t("refreshing") : lastUpdated ? `${t("updated")} ${lastUpdated.toLocaleTimeString()}` : t("notLoaded")}
            {status === "error" && <span className="mx-2 text-red-500">· {t("quoteError")}</span>}
          </p>
          <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${isLive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-emerald-500" : "bg-amber-500"}`} />
            {isLive ? t("liveData") : t("offlineData")}
            {view.holdings.length > 0 ? ` · ${t("livePricesCount", { n: livePriceCount })}` : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LangToggle />
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm">
            <option value="ALL">{t("allPortfolios")}</option>
            {portfolios.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>

          {selectedId === "ALL" && (
            <select value={displayCcy} onChange={(e) => setDisplayCcy(e.target.value)} title={t("displayCurrency")} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm">
              {usedCurrencies.map((c) => (<option key={c}>{c}</option>))}
            </select>
          )}

          <select value={autoMs} onChange={(e) => setAutoMs(Number(e.target.value))} title={t("autoRefresh")} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm">
            {AUTO_OPTIONS.map((o) => (<option key={o.ms} value={o.ms}>{t("auto")}: {o.key === "off" ? t("off") : o.key}</option>))}
          </select>

          <div className="flex overflow-hidden rounded-full border border-slate-200 bg-white text-base">
            {[["light", "☀️"], ["dim", "🌙"], ["dark", "⭐"]].map(([id, icon]) => (
              <button
                key={id}
                onClick={() => setTheme(id)}
                title={t("theme_" + id)}
                aria-pressed={theme === id}
                className={`px-2.5 py-1 transition ${theme === id ? "bg-violet-500" : "hover:bg-slate-50"}`}
              >
                {icon}
              </button>
            ))}
          </div>
          <button
            onClick={() => setPrivacy((p) => !p)}
            title={privacy ? t("showValues") : t("hideValues")}
            aria-pressed={privacy}
            className={`flex h-8 w-8 items-center justify-center rounded-full border text-base ${privacy ? "border-violet-300 bg-violet-50" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}
          >
            {privacy ? "🙈" : "👁️"}
          </button>
          <button onClick={() => refresh(true)} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("refresh")}</button>
          <button onClick={() => setShowManager(true)} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("manage")}</button>
          <button onClick={() => setShowForm((s) => !s)} className="rounded-full bg-violet-500 px-5 py-1.5 text-sm font-semibold text-white shadow-soft transition hover:bg-violet-600">{showForm ? t("close") : t("add")}</button>
          <div className="relative">
            <button onClick={() => setExportOpen((o) => !o)} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("export")} ▾</button>
            {exportOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setExportOpen(false)} />
                <div className="absolute end-0 z-30 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-100 bg-white py-1.5 shadow-soft-lg">
                  <button onClick={handleExportJson} className="block w-full px-3 py-2 text-start text-sm text-slate-700 hover:bg-slate-50">{t("exportJson")}</button>
                  <button onClick={handleExportExcel} className="block w-full px-3 py-2 text-start text-sm text-slate-700 hover:bg-slate-50">{t("exportExcel")}</button>
                </div>
              </>
            )}
          </div>
          <button onClick={() => fileRef.current?.click()} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("import")}</button>
          <input ref={fileRef} type="file" accept="application/json" onChange={onImportFile} className="hidden" />
        </div>
      </div>

      {showManager && (
        <PortfolioManager
          portfolios={portfolios}
          onAdd={data.addPortfolio}
          onUpdate={data.updatePortfolio}
          onRemove={data.removePortfolio}
          onClose={() => setShowManager(false)}
          lang={lang}
        />
      )}

      {showForm && <TransactionForm portfolios={portfolios} onAdd={data.addTransaction} lang={lang} />}

      {Object.keys(errors).filter((k) => k !== "_global").length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          {t("noLiveQuoteFor")}: {Object.keys(errors).filter((k) => k !== "_global").join(", ")}. {t("costBasisShown")}
        </div>
      )}

      <MetricsSummary totals={view.totals} currency={view.currency} lang={lang} />

      <AllocationCharts byAssetType={view.byType} byPortfolio={view.byPortfolio} currency={view.currency} lang={lang} />

      <PortfolioHeatmap holdings={view.holdings} currency={view.currency} lang={lang} />

      <RebalancingAlerts rebalance={rebalance} targets={data.targets} onTargetChange={data.setTarget} currency={view.currency} lang={lang} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DividendTracker holdings={view.holdings} currency={view.currency} lang={lang} fundamentals={fundamentals} />
        <BenchmarkComparison comparison={bench} benchmarkLabel="SPY" lang={lang} />
      </div>

      <InvestmentsTable rows={view.holdings} baseCurrency={view.currency} lang={lang} onDelete={handleDelete} onAdjust={handleAdjust} onAvgCostChange={handleAvgCostChange} overrides={data.costOverrides} fundamentals={fundamentals} />

      <section className="space-y-4 border-t border-slate-200 pt-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("advancedAnalytics")}</h2>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AssetClassDonut data={view.byType} currency={view.currency} lang={lang} />
          <SectorAllocation data={sectorAlloc} currency={view.currency} loading={fundStatus === "loading"} lang={lang} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <IncomeCalendar data={divCalendar} currency={view.currency} lang={lang} />
          <IncomeGoalProgress annual={view.totals.annualDividendBase} target={data.incomeTarget} currency={view.currency} onTargetChange={data.setIncomeTarget} lang={lang} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PortfolioHealthScore diversification={diversification} lang={lang} />
          <CompareWidget rows={compareRows} lang={lang} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AnalystSentimentGauge mean={consensus.agg.meanScore} lang={lang} />
          <AnalystConsensus consensus={consensus} loading={fundStatus === "loading"} lang={lang} />
        </div>

        <StrengthsWeaknesses strengths={sw.strengths} risks={sw.risks} lang={lang} />
      </section>
    </div>
  );
}
