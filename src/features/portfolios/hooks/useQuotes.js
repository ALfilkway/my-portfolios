// useQuotes.js — fetches live asset quotes + required FX pairs, with manual and
// optional auto-refresh. Derives the set of FX symbols from the assets' currencies
// vs. each portfolio's base currency.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchQuotes } from "../services/quoteService";
import { fxSymbol } from "../utils/finance";
import { BASE_CURRENCIES } from "../data/seed";

// Build the list of FX pairs needed to convert every asset currency to every
// base currency in use. We can't know an asset's true currency until quoted, so
// we seed from the transaction-declared currency and refine after the first fetch.
function deriveFxSymbols(portfolios, transactions, quotes) {
  const bases = new Set(portfolios.map((p) => p.baseCurrency));
  const assetCcys = new Set();
  for (const t of transactions) {
    const q = quotes[t.ticker];
    assetCcys.add((q && q.currency) || t.currency);
  }
  const pairs = new Set();
  for (const base of bases) {
    for (const ccy of assetCcys) {
      if (ccy && base && ccy !== base) pairs.add(fxSymbol(ccy, base));
    }
  }
  // Base -> every selectable display currency, so switching the global currency
  // dropdown (incl. currencies that aren't a portfolio base) always has a live
  // cross-rate to convert with instead of falling back to a flat 1:1.
  const displayCcys = new Set([...bases, ...BASE_CURRENCIES]);
  for (const base of bases) {
    for (const disp of displayCcys) {
      if (base && disp && base !== disp) pairs.add(fxSymbol(base, disp));
    }
  }
  return [...pairs];
}

export function useQuotes(portfolios, transactions, options = {}) {
  const { autoRefreshMs = 0, benchmarks = ["SPY", "^KWSE"] } = options;
  const [quotes, setQuotes] = useState({});
  const [fxQuotes, setFxQuotes] = useState({});
  const [benchmarkQuotes, setBenchmarkQuotes] = useState({});
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errors, setErrors] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);
  const abortRef = useRef(null);

  const assetSymbols = useMemo(
    () => [...new Set(transactions.map((t) => t.ticker).filter(Boolean))],
    [transactions]
  );

  const refresh = useCallback(
    async (force = true) => {
      if (assetSymbols.length === 0 && benchmarks.length === 0) return;
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setStatus("loading");
      try {
        // First pass: assets + benchmarks. FX depends on resolved currencies.
        const { quotes: aQ, errors: aErr } = await fetchQuotes(
          [...assetSymbols, ...benchmarks],
          { force, signal: ctrl.signal }
        );

        const assetMap = {};
        const benchMap = {};
        for (const [sym, q] of Object.entries(aQ)) {
          if (benchmarks.includes(sym)) benchMap[sym] = q;
          else assetMap[sym] = q;
        }

        // Second pass: FX pairs now that currencies are known.
        const fxSyms = deriveFxSymbols(portfolios, transactions, assetMap);
        let fxMap = {};
        if (fxSyms.length) {
          const { quotes: fQ } = await fetchQuotes(fxSyms, {
            force,
            signal: ctrl.signal,
          });
          fxMap = fQ;
        }

        setQuotes(assetMap);
        setBenchmarkQuotes(benchMap);
        setFxQuotes(fxMap);
        setErrors(aErr);
        setLastUpdated(new Date());
        setStatus("success");
      } catch (e) {
        if (e.name === "AbortError") return;
        setStatus("error");
        setErrors((prev) => ({ ...prev, _global: String(e.message || e) }));
      }
    },
    [assetSymbols, benchmarks, portfolios, transactions]
  );

  // Initial + dependency-driven fetch.
  useEffect(() => {
    refresh(false);
    return () => abortRef.current && abortRef.current.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetSymbols.join(",")]);

  // Optional auto-refresh.
  useEffect(() => {
    if (!autoRefreshMs) return;
    const id = setInterval(() => refresh(true), autoRefreshMs);
    return () => clearInterval(id);
  }, [autoRefreshMs, refresh]);

  return {
    quotes,
    fxQuotes,
    benchmarkQuotes,
    status,
    errors,
    lastUpdated,
    refresh,
  };
}
