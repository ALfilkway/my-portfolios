// finance.js — pure, deterministic financial math for MyPortfolios.
// All money math goes through these helpers so valuation/P&L stay consistent.
//
// Conventions:
//  - "asset currency" = the currency the security trades in (quote.currency).
//  - "base currency"  = the portfolio's reporting currency (portfolio.baseCurrency).
//  - A transaction's FX_Rate is asset->base at purchase time. Live FX uses a
//    USDKWD=X-style quote fetched separately.
//  - Quantity > 0 is a BUY; a SELL is modeled with side === 'SELL'.
//  - Cost basis uses the weighted-average-cost method (incl. fees on buys).

// ---- rounding helpers -------------------------------------------------------

export function round(value, dp = 2) {
  if (value == null || !isFinite(value)) return 0;
  const f = Math.pow(10, dp);
  return Math.round((value + Number.EPSILON) * f) / f;
}

// Coerce any value (incl. numeric strings like "290.55") to a finite number, else
// null. Guards the valuation math against a single bad/missing field producing
// NaN and cascading a zero across the whole portfolio.
function toNum(v) {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

// ---- per-ticker position from a transaction list ----------------------------

export function buildPosition(transactions) {
  const txs = [...transactions].sort(
    (a, b) => new Date(a.purchaseDate) - new Date(b.purchaseDate)
  );

  let qty = 0;
  let costAsset = 0;
  let costBase = 0;
  let feesTotal = 0;
  let realizedBase = 0;

  for (const t of txs) {
    const q = Math.abs(Number(t.quantity) || 0);
    const price = Number(t.purchasePrice) || 0;
    const fx = Number(t.fxRate) || 1;
    const fees = Number(t.fees) || 0;
    const side = (t.side || "BUY").toUpperCase();
    feesTotal += fees;

    if (side === "SELL") {
      if (qty <= 0) continue;
      const sellQty = Math.min(q, qty);
      const avgAsset = costAsset / qty;
      const avgBase = costBase / qty;
      const proceedsBase = sellQty * price * fx - fees;
      realizedBase += proceedsBase - sellQty * avgBase;
      costAsset -= sellQty * avgAsset;
      costBase -= sellQty * avgBase;
      qty -= sellQty;
    } else {
      costAsset += q * price + fees;
      costBase += (q * price + fees) * fx;
      qty += q;
    }
  }

  const avgCostAsset = qty > 0 ? costAsset / qty : 0;
  const avgCostBase = qty > 0 ? costBase / qty : 0;

  return {
    quantity: round(qty, 8),
    avgCostAsset: round(avgCostAsset, 6),
    avgCostBase: round(avgCostBase, 6),
    costBasisAsset: round(costAsset, 2),
    costBasisBase: round(costBase, 2),
    fees: round(feesTotal, 2),
    realizedBase: round(realizedBase, 2),
  };
}

// ---- valuation of an open position ------------------------------------------

export function valuePosition(position, quote, fxToBase = 1) {
  const price = toNum(quote && quote.price);
  const prevClose = toNum(quote && quote.previousClose);
  const qty = position.quantity;

  const hasPrice = price != null && qty > 0;
  const marketValueAsset = hasPrice ? qty * price : 0;
  const marketValueBase = hasPrice ? marketValueAsset * fxToBase : 0;

  const unrealizedBase = hasPrice ? marketValueBase - position.costBasisBase : 0;
  const unrealizedPct =
    hasPrice && position.costBasisBase > 0 ? (unrealizedBase / position.costBasisBase) * 100 : 0;

  // Daily movement — prefer the proxy's own change/changePercent, falling back to
  // price − previousClose. Robust to a missing previousClose so the Day Change
  // card never freezes at zero when the quote carries a change value.
  const qChange = toNum(quote && quote.change);
  const qChangePct = toNum(quote && quote.changePercent);
  const dayChangePerShare =
    qChange != null ? qChange : price != null && prevClose != null ? price - prevClose : 0;
  const dayChangeBase = hasPrice ? qty * dayChangePerShare * fxToBase : 0;
  const dayChangePct =
    qChangePct != null ? qChangePct : prevClose && price != null ? (dayChangePerShare / prevClose) * 100 : 0;

  const divRate = toNum(quote && quote.dividendRate);
  const divYield = toNum(quote && quote.dividendYield);
  const perShareDiv =
    divRate != null ? divRate : divYield != null && price != null ? divYield * price : 0;
  const annualDividendBase = hasPrice ? qty * perShareDiv * fxToBase : 0;

  return {
    priceAvailable: hasPrice,
    currentPriceAsset: price,
    marketValueAsset: round(marketValueAsset, 2),
    marketValueBase: round(marketValueBase, 2),
    unrealizedBase: round(unrealizedBase, 2),
    unrealizedPct: round(unrealizedPct, 2),
    dayChangeBase: round(dayChangeBase, 2),
    dayChangePct: round(dayChangePct, 2),
    annualDividendBase: round(annualDividendBase, 2),
    dividendYield: divYield != null ? divYield : 0,
  };
}

// ---- FX rate lookup ---------------------------------------------------------

export function fxSymbol(assetCcy, baseCcy) {
  return `${assetCcy}${baseCcy}=X`;
}

// Resolve a currency vs. USD (direct or inverse), used for triangulation.
function rateVsUsd(ccy, fxQuotes) {
  if (ccy === "USD") return 1;
  const d = fxQuotes[fxSymbol(ccy, "USD")];
  if (d && d.price) return d.price;
  const inv = fxQuotes[fxSymbol("USD", ccy)];
  if (inv && inv.price) return 1 / inv.price;
  return null;
}

export function resolveFxRate(assetCcy, baseCcy, fxQuotes) {
  if (!assetCcy || !baseCcy || assetCcy === baseCcy) return 1;
  const direct = fxQuotes[fxSymbol(assetCcy, baseCcy)];
  if (direct && direct.price) return direct.price;
  const inverse = fxQuotes[fxSymbol(baseCcy, assetCcy)];
  if (inverse && inverse.price) return 1 / inverse.price;
  // Triangulate via USD when no direct/inverse cross exists (e.g. KWD->SAR).
  if (assetCcy !== "USD" && baseCcy !== "USD") {
    const a = rateVsUsd(assetCcy, fxQuotes);
    const b = rateVsUsd(baseCcy, fxQuotes);
    if (a != null && b) return a / b;
  }
  return null;
}

// ---- portfolio + total aggregation ------------------------------------------

export function computePortfolio(portfolio, transactions, quotes, fxQuotes, overrides = {}) {
  const base = portfolio.baseCurrency;
  const byTicker = {};
  for (const t of transactions) {
    if (t.portfolioId !== portfolio.id) continue;
    (byTicker[t.ticker] ||= []).push(t);
  }

  const holdings = [];
  let totalValueBase = 0;
  let totalCostBase = 0;
  let totalDayChangeBase = 0;
  let totalDividendBase = 0;
  let totalRealizedBase = 0;

  for (const ticker of Object.keys(byTicker)) {
    const txs = byTicker[ticker];
    const position = buildPosition(txs);
    totalRealizedBase += position.realizedBase;
    if (position.quantity <= 0) continue;

    const quote = quotes[ticker] || null;
    const assetCcy = (quote && quote.currency) || txs[0].currency || base;
    const fxLive = resolveFxRate(assetCcy, base, fxQuotes);
    const fxToBase = fxLive != null ? fxLive : Number(txs[txs.length - 1].fxRate) || 1;

    // Manual avg-cost override (set inline in the Investments table) takes
    // ABSOLUTE priority over the transaction-derived average for ALL P&L and
    // percentage math. We re-base the cost using the SAME live FX that values
    // the position, so unrealized = qty * (price − override) * fxToBase exactly
    // and the % change is (price − override) / override. Transaction history is
    // left intact; only the holding's cost basis is re-derived.
    const ovKey = `${portfolio.id}:${ticker}`;
    let manualCost = false;
    if (overrides[ovKey] != null) {
      const ov = Number(overrides[ovKey]);
      if (isFinite(ov) && ov >= 0) {
        manualCost = true;
        position.avgCostAsset = round(ov, 6);
        position.avgCostBase = round(ov * fxToBase, 6);
        position.costBasisAsset = round(ov * position.quantity, 2);
        position.costBasisBase = round(ov * position.quantity * fxToBase, 2);
      }
    }

    let val = valuePosition(position, quote || {}, fxToBase);
    // Safe fallback: when no live quote resolves, value the position at its
    // cost basis (avg cost) so totals/P&L never collapse to zero. Flagged
    // `estimated` so the UI can mark it; polling continues and live data
    // replaces this on the next successful refresh.
    let estimated = false;
    if (!val.priceAvailable) {
      estimated = true;
      val = {
        priceAvailable: false,
        currentPriceAsset: null, // keep market price distinct from cost basis
        marketValueAsset: position.costBasisAsset,
        marketValueBase: position.costBasisBase,
        unrealizedBase: 0,
        unrealizedPct: 0,
        dayChangeBase: 0,
        dayChangePct: 0,
        annualDividendBase: 0,
        dividendYield: 0,
      };
    }

    const meta = txs[0];
    holdings.push({
      ticker,
      name: (quote && quote.name) || meta.assetName || ticker,
      assetType: meta.assetType || "Other",
      assetCurrency: assetCcy,
      fxToBase,
      fxStale: fxLive == null,
      quantity: position.quantity,
      avgCostAsset: position.avgCostAsset,
      avgCostBase: position.avgCostBase,
      costBasisBase: position.costBasisBase,
      manualCost,
      realizedBase: position.realizedBase,
      // Pass-through market extras for the pro table (asset-currency, display-only).
      spark: quote && Array.isArray(quote.spark) ? quote.spark : null,
      extendedPrice: quote && quote.extendedPrice != null ? quote.extendedPrice : null,
      extendedLabel: (quote && quote.extendedLabel) || null,
      ...val,
      estimated,
    });

    totalValueBase += val.marketValueBase;
    totalCostBase += position.costBasisBase;
    totalDayChangeBase += val.dayChangeBase;
    totalDividendBase += val.annualDividendBase;
  }

  const unrealizedBase = totalValueBase - totalCostBase;
  const unrealizedPct = totalCostBase > 0 ? (unrealizedBase / totalCostBase) * 100 : 0;
  const prevValueBase = totalValueBase - totalDayChangeBase;
  const dayChangePct = prevValueBase > 0 ? (totalDayChangeBase / prevValueBase) * 100 : 0;

  holdings.sort((a, b) => b.marketValueBase - a.marketValueBase);

  return {
    portfolioId: portfolio.id,
    baseCurrency: base,
    holdings,
    totals: {
      valueBase: round(totalValueBase, 2),
      costBase: round(totalCostBase, 2),
      unrealizedBase: round(unrealizedBase, 2),
      unrealizedPct: round(unrealizedPct, 2),
      dayChangeBase: round(totalDayChangeBase, 2),
      dayChangePct: round(dayChangePct, 2),
      annualDividendBase: round(totalDividendBase, 2),
      realizedBase: round(totalRealizedBase, 2),
      dividendYieldPct: totalValueBase > 0 ? round((totalDividendBase / totalValueBase) * 100, 2) : 0,
    },
  };
}

// ---- allocation breakdowns --------------------------------------------------

export function allocationByAssetType(holdings) {
  const map = {};
  for (const h of holdings) map[h.assetType] = (map[h.assetType] || 0) + h.marketValueBase;
  return Object.entries(map)
    .map(([name, value]) => ({ name, value: round(value, 2) }))
    .sort((a, b) => b.value - a.value);
}

export function allocationByPortfolio(portfolioResults, portfolios) {
  const nameById = Object.fromEntries(portfolios.map((p) => [p.id, p.name]));
  return portfolioResults
    .map((r) => ({ name: nameById[r.portfolioId] || r.portfolioId, value: r.totals.valueBase }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function allocationPctByAssetType(holdings) {
  const alloc = allocationByAssetType(holdings);
  const total = alloc.reduce((s, d) => s + d.value, 0);
  return alloc.map((d) => ({
    ...d,
    pct: total > 0 ? round((d.value / total) * 100, 2) : 0,
  }));
}

// ---- benchmark comparison ---------------------------------------------------

export function benchmarkComparison(portfolioReturnPct, benchmarkQuote) {
  let benchReturnPct = 0;
  if (benchmarkQuote && benchmarkQuote.changePercent != null) {
    benchReturnPct = benchmarkQuote.changePercent;
  } else if (benchmarkQuote && benchmarkQuote.price != null && benchmarkQuote.previousClose) {
    benchReturnPct = ((benchmarkQuote.price - benchmarkQuote.previousClose) / benchmarkQuote.previousClose) * 100;
  }
  return {
    portfolioReturnPct: round(portfolioReturnPct, 2),
    benchmarkReturnPct: round(benchReturnPct, 2),
    alpha: round(portfolioReturnPct - benchReturnPct, 2),
  };
}

// Unique, de-duplicated ticker list for the fundamentals fetch — a Set guarantees
// each symbol is requested once regardless of how many portfolios hold it.
export function uniqueTickers(items = []) {
  return [...new Set(items.map((it) => (typeof it === "string" ? it : it && it.ticker)).filter(Boolean))];
}

// ---- smart rebalancing ------------------------------------------------------

export function computeRebalance(holdings, targets = {}, thresholdPct = 5) {
  const total = holdings.reduce((s, h) => s + h.marketValueBase, 0);
  const current = {};
  for (const h of holdings) current[h.assetType] = (current[h.assetType] || 0) + h.marketValueBase;
  const types = new Set([...Object.keys(targets), ...Object.keys(current)]);

  const rows = [];
  for (const type of types) {
    const value = current[type] || 0;
    const currentPct = total > 0 ? (value / total) * 100 : 0;
    const targetPct = Number(targets[type] ?? 0);
    const drift = currentPct - targetPct;
    const breach = Math.abs(drift) > thresholdPct + 1e-9;
    const deltaValue = value - (total * targetPct) / 100;
    rows.push({
      assetType: type,
      currentPct: round(currentPct, 2),
      targetPct: round(targetPct, 2),
      drift: round(drift, 2),
      breach,
      action: !breach ? "HOLD" : drift > 0 ? "TRIM" : "ADD",
      amountBase: round(Math.abs(deltaValue), 2),
    });
  }
  rows.sort((a, b) => Math.abs(b.drift) - Math.abs(a.drift));

  const targetSum = round(Object.values(targets).reduce((s, v) => s + Number(v || 0), 0), 2);
  return {
    rows,
    total: round(total, 2),
    breaches: rows.filter((r) => r.breach).length,
    targetSum,
    thresholdPct,
  };
}

// ============================================================================
// ADVANCED ANALYTICS — sector, dividends calendar, health, consensus, S/W.
// `fundamentals` is a map: ticker -> {
//   sector, industry, frequency, exDividendDate, recommendationKey,
//   recommendationMean, analyst: { strongBuy, buy, hold, sell, strongSell } }
// ============================================================================

function inferSector(holding, fund) {
  if (fund && fund.sector) return fund.sector;
  switch (holding.assetType) {
    case "Crypto":
      return "Crypto";
    case "Bond":
      return "Fixed Income";
    case "Mutual Fund":
      return "Diversified Fund";
    default:
      return "Unclassified";
  }
}

export function sectorAllocation(holdings, fundamentals = {}) {
  const map = {};
  for (const h of holdings) {
    if (h.marketValueBase <= 0) continue;
    const sector = inferSector(h, fundamentals[h.ticker]);
    map[sector] = (map[sector] || 0) + h.marketValueBase;
  }
  const total = Object.values(map).reduce((s, v) => s + v, 0);
  return Object.entries(map)
    .map(([name, value]) => ({
      name,
      value: round(value, 2),
      pct: total > 0 ? round((value / total) * 100, 2) : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

function clampFreq(f) {
  if (f >= 12) return 12;
  if (f >= 4) return 4;
  if (f >= 2) return 2;
  if (f >= 1) return 1;
  return 4;
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dividendCalendar(holdings, fundamentals = {}, opts = {}) {
  const monthsAhead = opts.monthsAhead || 12;
  const start = opts.start ? new Date(opts.start) : new Date();
  const startYear = start.getFullYear();
  const startMonth = start.getMonth();

  const buckets = [];
  for (let i = 0; i < monthsAhead; i++) {
    const d = new Date(startYear, startMonth + i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: MONTH_LABELS[d.getMonth()],
      year: d.getFullYear(),
      amount: 0,
    });
  }

  for (const h of holdings) {
    if (!(h.annualDividendBase > 0)) continue;
    const fund = fundamentals[h.ticker] || {};
    const freq = clampFreq(Number(fund.frequency) || 4);
    const per = h.annualDividendBase / freq;
    const step = monthsAhead / freq;

    let anchor = 0;
    if (fund.exDividendDate) {
      const ex = new Date(fund.exDividendDate);
      if (!isNaN(ex)) anchor = (((ex.getMonth() - startMonth) % 12) + 12) % 12;
    }
    for (let k = 0; k < freq; k++) {
      const idx = (anchor + Math.round(k * step)) % monthsAhead;
      buckets[idx].amount += per;
    }
  }

  return buckets.map((b) => ({ ...b, amount: round(b.amount, 2) }));
}

export function diversificationScore(holdings, sectorAlloc = []) {
  const live = holdings.filter((h) => h.marketValueBase > 0);
  const total = live.reduce((s, h) => s + h.marketValueBase, 0);
  if (live.length === 0 || total <= 0) {
    return { score: 0, grade: "—", effectiveN: 0, maxHoldingPct: 0, maxSectorPct: 0, assetTypes: 0, factors: [] };
  }
  const weights = live.map((h) => h.marketValueBase / total);
  const hhi = weights.reduce((s, w) => s + w * w, 0);
  const effectiveN = hhi > 0 ? 1 / hhi : 0;
  const maxHoldingPct = Math.max(...weights) * 100;
  const maxSectorPct = sectorAlloc.length ? Math.max(...sectorAlloc.map((s) => s.pct)) : 0;
  const assetTypes = new Set(live.map((h) => h.assetType)).size;

  let score = Math.max(0, Math.min(100, ((effectiveN - 1) / (8 - 1)) * 100));
  if (maxHoldingPct > 30) score -= maxHoldingPct - 30;
  if (maxSectorPct > 40) score -= (maxSectorPct - 40) * 0.8;
  score += Math.min(assetTypes - 1, 3) * 3;
  score = round(Math.max(0, Math.min(100, score)), 0);

  const grade = score >= 80 ? "A" : score >= 65 ? "B" : score >= 50 ? "C" : score >= 35 ? "D" : "E";
  const factors = [
    { label: "Effective holdings", value: round(effectiveN, 1) },
    { label: "Largest position", value: `${round(maxHoldingPct, 1)}%` },
    { label: "Largest sector", value: `${round(maxSectorPct, 1)}%` },
    { label: "Asset classes", value: assetTypes },
  ];
  return {
    score,
    grade,
    effectiveN: round(effectiveN, 1),
    maxHoldingPct: round(maxHoldingPct, 1),
    maxSectorPct: round(maxSectorPct, 1),
    assetTypes,
    factors,
  };
}

export function analystConsensus(holdings, fundamentals = {}, topN = 8) {
  const rows = [];
  const agg = { strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0 };
  let meanWeight = 0;
  let meanSum = 0;
  let wWeight = 0, wBuy = 0, wHold = 0, wSell = 0; // value-weighted consensus

  // Aggregate positions by ticker first (a ticker held in several portfolios is
  // ONE company): sum its market value and list it once. Prevents double-counting
  // in the value-weighted consensus and duplicate rows in the analyst list.
  const byTicker = new Map();
  for (const h of holdings) {
    const cur = byTicker.get(h.ticker);
    if (cur) cur.marketValueBase += h.marketValueBase || 0;
    else byTicker.set(h.ticker, { ticker: h.ticker, name: h.name, marketValueBase: h.marketValueBase || 0 });
  }
  const ranked = [...byTicker.values()].sort((a, b) => b.marketValueBase - a.marketValueBase);
  for (const h of ranked) {
    const f = fundamentals[h.ticker];
    const a = f && f.analyst;
    if (!a) continue;
    const counts = {
      strongBuy: Number(a.strongBuy) || 0,
      buy: Number(a.buy) || 0,
      hold: Number(a.hold) || 0,
      sell: Number(a.sell) || 0,
      strongSell: Number(a.strongSell) || 0,
    };
    const total = counts.strongBuy + counts.buy + counts.hold + counts.sell + counts.strongSell;
    if (total === 0) continue;
    for (const k of Object.keys(agg)) agg[k] += counts[k];
    if (f.recommendationMean != null) {
      meanSum += f.recommendationMean * h.marketValueBase;
      meanWeight += h.marketValueBase;
    }
    // Value-weighted Buy/Hold/Sell: each holding contributes its own rating mix
    // scaled by its current market value, so larger positions dominate the bar.
    const w = h.marketValueBase > 0 ? h.marketValueBase : 0;
    if (w > 0) {
      const hBuy = counts.strongBuy + counts.buy, hHold = counts.hold, hSell = counts.sell + counts.strongSell;
      wBuy += (hBuy / total) * w; wHold += (hHold / total) * w; wSell += (hSell / total) * w; wWeight += w;
    }
    // Show ALL covered holdings (no cap) so the panel reflects the full book.
    rows.push({
      ticker: h.ticker,
      name: h.name,
      recommendationKey: f.recommendationKey || null,
      recommendationMean: f.recommendationMean != null ? round(f.recommendationMean, 2) : null,
      total,
      marketValueBase: round(h.marketValueBase, 2),
      ...counts,
    });
  }

  const buy = agg.strongBuy + agg.buy;
  const hold = agg.hold;
  const sell = agg.sell + agg.strongSell;
  const total = buy + hold + sell;
  const pct = (v) => (total > 0 ? round((v / total) * 100, 1) : 0);
  const meanScore = meanWeight > 0 ? round(meanSum / meanWeight, 2) : null;
  const wPct = (v) => (wWeight > 0 ? round((v / wWeight) * 100, 1) : 0);
  let label = "No coverage";
  if (total > 0) {
    if (meanScore != null) {
      label =
        meanScore <= 1.5 ? "Strong Buy" : meanScore <= 2.5 ? "Buy" : meanScore <= 3.5 ? "Hold" : meanScore <= 4.5 ? "Sell" : "Strong Sell";
    } else {
      const bp = pct(buy);
      const sp = pct(sell);
      label = bp >= 60 ? "Buy" : sp >= 60 ? "Sell" : "Hold";
    }
  }

  return {
    rows,
    covered: rows.length,
    agg: { buy, hold, sell, total, buyPct: pct(buy), holdPct: pct(hold), sellPct: pct(sell), wBuyPct: wPct(wBuy), wHoldPct: wPct(wHold), wSellPct: wPct(wSell), weighted: wWeight > 0, meanScore, label },
  };
}

export function strengthsWeaknesses(ctx) {
  const { totals, sectorAlloc = [], diversification, consensus, holdings = [], incomeTargetProgress } = ctx;
  const strengths = [];
  const risks = [];

  if (diversification) {
    if (diversification.score >= 70) strengths.push({ key: "swWellDiversified", vars: { score: diversification.score } });
    else if (diversification.score < 50) risks.push({ key: "swLimitedDiversification", vars: { score: diversification.score } });
    if (diversification.maxHoldingPct > 25) risks.push({ key: "swConcentratedPosition", vars: { pct: diversification.maxHoldingPct } });
  }
  const topSector = sectorAlloc[0];
  if (topSector) {
    if (topSector.pct > 40) risks.push({ key: "swHighSectorConcentration", vars: { sector: topSector.name, pct: topSector.pct } });
    else if (sectorAlloc.length >= 4) strengths.push({ key: "swBroadSectorSpread", vars: { n: sectorAlloc.length } });
  }
  if (totals) {
    if (totals.dividendYieldPct >= 3) strengths.push({ key: "swStrongYield", vars: { pct: totals.dividendYieldPct } });
    if (totals.unrealizedPct >= 10) strengths.push({ key: "swHealthyGain", vars: { pct: totals.unrealizedPct } });
    if (totals.unrealizedPct <= -10) risks.push({ key: "swDrawdown", vars: { pct: totals.unrealizedPct } });
  }
  if (consensus && consensus.agg.total > 0) {
    if (consensus.agg.buyPct >= 60) strengths.push({ key: "swFavorableConsensus", vars: { pct: consensus.agg.buyPct } });
    if (consensus.agg.sellPct >= 30) risks.push({ key: "swAnalystCaution", vars: { pct: consensus.agg.sellPct } });
  }
  const noQuote = holdings.filter((h) => !h.priceAvailable).length;
  if (noQuote > 0) risks.push({ key: "swMissingQuotes", vars: { n: noQuote } });
  if (incomeTargetProgress != null && incomeTargetProgress >= 100) strengths.push({ key: "swIncomeTargetReached", vars: {} });

  if (strengths.length === 0) strengths.push({ key: "swAddHoldings", vars: {} });
  if (risks.length === 0) risks.push({ key: "swNoMajorRisks", vars: {} });
  return { strengths, risks };
}

// ---- combined-view currency conversion --------------------------------------
// Converts one portfolio result (already in its native base) into a chosen
// display currency using live base->display FX. Ratios (pct fields) are
// currency-invariant and pass through unchanged. `fxConverted` flags whether a
// real rate was applied (false => rate unavailable, values left unconverted).
export function convertResultToCurrency(result, displayCcy, fxQuotes) {
  if (result.baseCurrency === displayCcy) return { ...result, fxConverted: true };
  const fx = resolveFxRate(result.baseCurrency, displayCcy, fxQuotes);
  const rate = fx != null ? fx : 1;
  const conv = (v) => round(v * rate, 2);
  const holdings = result.holdings.map((h) => ({
    ...h,
    marketValueBase: conv(h.marketValueBase),
    costBasisBase: conv(h.costBasisBase),
    unrealizedBase: conv(h.unrealizedBase),
    dayChangeBase: conv(h.dayChangeBase),
    annualDividendBase: conv(h.annualDividendBase),
    realizedBase: conv(h.realizedBase),
  }));
  const t = result.totals;
  return {
    ...result,
    baseCurrency: displayCcy,
    fxConverted: fx != null,
    holdings,
    totals: {
      ...t,
      valueBase: conv(t.valueBase),
      costBase: conv(t.costBase),
      dayChangeBase: conv(t.dayChangeBase),
      annualDividendBase: conv(t.annualDividendBase),
      realizedBase: conv(t.realizedBase),
    },
  };
}
