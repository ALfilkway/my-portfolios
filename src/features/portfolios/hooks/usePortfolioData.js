// usePortfolioData.js — relational state for portfolios + transactions.
// Persists to localStorage and exposes CRUD + JSON import/export + rebalance
// targets + an annual income goal.

import { useCallback, useMemo } from "react";
import { useLocalStorage } from "./useLocalStorage";
import { seedPortfolios, seedTransactions, defaultTargets, DEFAULT_INCOME_TARGET, uid } from "../data/seed";

const PORTFOLIOS_KEY = "myportfolios.portfolios.v1";
const TX_KEY = "myportfolios.transactions.v1";
const TARGETS_KEY = "myportfolios.targets.v1";
const INCOME_KEY = "myportfolios.incomeTarget.v1";
const OVERRIDES_KEY = "myportfolios.costOverrides.v1";
const SCHEMA_VERSION = 1;

export function usePortfolioData() {
  const [portfolios, setPortfolios] = useLocalStorage(PORTFOLIOS_KEY, seedPortfolios);
  const [transactions, setTransactions] = useLocalStorage(TX_KEY, seedTransactions);
  const [targets, setTargets] = useLocalStorage(TARGETS_KEY, defaultTargets);
  const [incomeTarget, setIncomeTarget] = useLocalStorage(INCOME_KEY, DEFAULT_INCOME_TARGET);
  const [costOverrides, setCostOverrides] = useLocalStorage(OVERRIDES_KEY, {});

  const setTarget = useCallback(
    (assetType, value) => setTargets((prev) => ({ ...prev, [assetType]: Number(value) || 0 })),
    [setTargets]
  );

  // Manual avg-cost override, keyed `${portfolioId}:${ticker}`. Empty/blank clears it.
  const setCostOverride = useCallback(
    (portfolioId, ticker, value) =>
      setCostOverrides((prev) => {
        const key = `${portfolioId}:${ticker}`;
        const next = { ...prev };
        if (value === "" || value == null || !isFinite(Number(value))) delete next[key];
        else next[key] = Number(value);
        return next;
      }),
    [setCostOverrides]
  );
  const clearCostOverride = useCallback(
    (portfolioId, ticker) =>
      setCostOverrides((prev) => {
        const next = { ...prev };
        delete next[`${portfolioId}:${ticker}`];
        return next;
      }),
    [setCostOverrides]
  );

  const addPortfolio = useCallback(
    (data) => {
      const p = { id: uid("pf"), ...data };
      setPortfolios((prev) => [...prev, p]);
      return p;
    },
    [setPortfolios]
  );

  const updatePortfolio = useCallback(
    (id, patch) => setPortfolios((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))),
    [setPortfolios]
  );

  const removePortfolio = useCallback(
    (id) => {
      setPortfolios((prev) => prev.filter((p) => p.id !== id));
      setTransactions((prev) => prev.filter((t) => t.portfolioId !== id));
    },
    [setPortfolios, setTransactions]
  );

  const addTransaction = useCallback(
    (data) => {
      const t = { id: uid("tx"), side: "BUY", fees: 0, fxRate: 1, ...data };
      setTransactions((prev) => [...prev, t]);
      return t;
    },
    [setTransactions]
  );

  const updateTransaction = useCallback(
    (id, patch) => setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t))),
    [setTransactions]
  );

  const removeTransaction = useCallback(
    (id) => setTransactions((prev) => prev.filter((t) => t.id !== id)),
    [setTransactions]
  );

  // Remove an entire holding: drops every transaction for a ticker in a portfolio.
  const removeHolding = useCallback(
    (portfolioId, ticker) =>
      setTransactions((prev) => prev.filter((t) => !(t.portfolioId === portfolioId && t.ticker === ticker))),
    [setTransactions]
  );

  // Quick quantity nudge: appends a BUY (delta>0) or SELL (delta<0) at avg cost,
  // keeping the relational transaction model and cost-averaging intact.
  const adjustHolding = useCallback(
    ({ portfolioId, ticker, assetType, assetName, currency, fxRate, price }, delta) => {
      const qty = Math.abs(Number(delta) || 0);
      if (qty <= 0) return;
      setTransactions((prev) => [
        ...prev,
        {
          id: uid("tx"),
          portfolioId,
          assetType: assetType || "Equity",
          ticker,
          assetName: assetName || ticker,
          side: delta >= 0 ? "BUY" : "SELL",
          purchaseDate: new Date().toISOString().slice(0, 10),
          quantity: qty,
          purchasePrice: Number(price) || 0,
          currency: currency || "USD",
          fxRate: Number(fxRate) || 1,
          fees: 0,
        },
      ]);
    },
    [setTransactions]
  );

  const exportData = useCallback(() => {
    const payload = {
      schema: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      portfolios,
      transactions,
      targets,
      incomeTarget,
      costOverrides,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `myportfolios-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [portfolios, transactions, targets, incomeTarget, costOverrides]);

  const importData = useCallback(
    (json) => {
      const data = typeof json === "string" ? JSON.parse(json) : json;
      if (!Array.isArray(data.portfolios) || !Array.isArray(data.transactions)) {
        throw new Error("Invalid backup: missing portfolios/transactions arrays.");
      }
      setPortfolios(data.portfolios);
      setTransactions(data.transactions);
      if (data.targets && typeof data.targets === "object") setTargets(data.targets);
      if (typeof data.incomeTarget === "number") setIncomeTarget(data.incomeTarget);
      if (data.costOverrides && typeof data.costOverrides === "object") setCostOverrides(data.costOverrides);
    },
    [setPortfolios, setTransactions, setTargets, setIncomeTarget, setCostOverrides]
  );

  const resetToSeed = useCallback(() => {
    setPortfolios(seedPortfolios);
    setTransactions(seedTransactions);
    setTargets(defaultTargets);
    setIncomeTarget(DEFAULT_INCOME_TARGET);
    setCostOverrides({});
  }, [setPortfolios, setTransactions, setTargets, setIncomeTarget, setCostOverrides]);

  const tickers = useMemo(
    () => [...new Set(transactions.map((t) => t.ticker).filter(Boolean))],
    [transactions]
  );

  return {
    portfolios,
    transactions,
    targets,
    incomeTarget,
    costOverrides,
    tickers,
    setTarget,
    setTargets,
    setIncomeTarget,
    setCostOverride,
    clearCostOverride,
    addPortfolio,
    updatePortfolio,
    removePortfolio,
    addTransaction,
    updateTransaction,
    removeTransaction,
    removeHolding,
    adjustHolding,
    exportData,
    importData,
    resetToSeed,
  };
}
