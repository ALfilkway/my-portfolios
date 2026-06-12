// finance.test.js — unit tests for the pure financial math.
// Run from repo root:  npm test   (or: node --test)
// No test framework needed — uses Node's built-in runner (Node 18+).
import test from "node:test";
import assert from "node:assert/strict";
import {
  round,
  buildPosition,
  valuePosition,
  computePortfolio,
  resolveFxRate,
  allocationByAssetType,
  allocationPctByAssetType,
  benchmarkComparison,
  computeRebalance,
} from "../src/features/portfolios/utils/finance.js";

const tx = (o) => ({ side: "BUY", fxRate: 1, fees: 0, purchaseDate: "2024-01-01", ...o });
const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test("round guards binary float error", () => {
  assert.equal(round(1.005, 2), 1.01);
  assert.equal(round(2210 / 20, 2), 110.5);
});

test("weighted-average cost capitalizes fees", () => {
  const p = buildPosition([
    tx({ ticker: "X", quantity: 10, purchasePrice: 100, fees: 5 }),
    tx({ ticker: "X", quantity: 10, purchasePrice: 120, fees: 5, purchaseDate: "2024-02-01" }),
  ]);
  assert.equal(p.quantity, 20);
  assert.equal(p.costBasisAsset, 2210); // 1005 + 1205
  assert.equal(p.avgCostAsset, 110.5);
});

test("realized P&L on a partial sell, average-cost method", () => {
  const p = buildPosition([
    tx({ ticker: "Y", quantity: 10, purchasePrice: 100 }),
    tx({ ticker: "Y", quantity: 4, purchasePrice: 150, side: "SELL", purchaseDate: "2024-03-01" }),
  ]);
  assert.equal(p.quantity, 6);
  assert.equal(p.costBasisAsset, 600); // 6 units @ 100
  assert.equal(p.realizedBase, 200); // 4 * (150 - 100)
});

test("sell cannot exceed held quantity", () => {
  const p = buildPosition([
    tx({ ticker: "Z", quantity: 5, purchasePrice: 10 }),
    tx({ ticker: "Z", quantity: 99, purchasePrice: 20, side: "SELL", purchaseDate: "2024-02-01" }),
  ]);
  assert.equal(p.quantity, 0);
  assert.equal(p.realizedBase, 50); // 5 * (20 - 10)
});

test("FX cost basis converts to base currency at purchase rate", () => {
  const p = buildPosition([
    tx({ ticker: "AAPL", quantity: 30, purchasePrice: 183.5, fxRate: 0.307, fees: 3 }),
  ]);
  assert.equal(p.costBasisAsset, 5508); // 30*183.5 + 3
  near(p.costBasisBase, 1690.96); // 5508 * 0.307
});

test("valuePosition computes value, unrealized, daily, dividends in base ccy", () => {
  const p = buildPosition([
    tx({ ticker: "AAPL", quantity: 30, purchasePrice: 183.5, fxRate: 0.307, fees: 3 }),
  ]);
  const v = valuePosition(p, { price: 200, previousClose: 198, currency: "USD", dividendRate: 1.0 }, 0.31);
  near(v.marketValueBase, 1860); // 30*200*0.31
  near(v.unrealizedBase, 169.04); // 1860 - 1690.96
  near(v.dayChangeBase, 18.6); // 30*(200-198)*0.31
  near(v.annualDividendBase, 9.3); // 30*1.0*0.31
});

test("valuePosition is safe when no live price", () => {
  const p = buildPosition([tx({ ticker: "Q", quantity: 5, purchasePrice: 10 })]);
  const v = valuePosition(p, {}, 1);
  assert.equal(v.priceAvailable, false);
  assert.equal(v.marketValueBase, 0);
  assert.equal(v.unrealizedBase, 0);
});

test("resolveFxRate handles same / direct / inverse / unknown", () => {
  assert.equal(resolveFxRate("KWD", "KWD", {}), 1);
  assert.equal(resolveFxRate("USD", "KWD", { "USDKWD=X": { price: 0.307 } }), 0.307);
  near(resolveFxRate("USD", "KWD", { "KWDUSD=X": { price: 3.257 } }), 1 / 3.257, 0.0001);
  assert.equal(resolveFxRate("USD", "KWD", {}), null);
});

test("computePortfolio rolls up a foreign holding into base currency", () => {
  const pf = { id: "pf1", name: "Test", baseCurrency: "KWD" };
  const txs = [tx({ id: "t", portfolioId: "pf1", assetType: "Equity", ticker: "AAPL", assetName: "Apple", quantity: 30, purchasePrice: 183.5, currency: "USD", fxRate: 0.307, fees: 3, purchaseDate: "2024-05-03" })];
  const quotes = { AAPL: { name: "Apple Inc.", price: 200, previousClose: 198, currency: "USD", dividendRate: 1.0, dividendYield: 0.005 } };
  const r = computePortfolio(pf, txs, quotes, { "USDKWD=X": { price: 0.31 } });
  assert.equal(r.holdings.length, 1);
  near(r.totals.valueBase, 1860, 0.5);
  near(r.totals.costBase, 1690.96, 0.5);
  near(r.totals.unrealizedBase, 169.04, 0.6);
});

test("computePortfolio falls back to transaction FX when live FX missing", () => {
  const pf = { id: "pf1", name: "Test", baseCurrency: "KWD" };
  const txs = [tx({ portfolioId: "pf1", assetType: "Equity", ticker: "AAPL", quantity: 10, purchasePrice: 100, currency: "USD", fxRate: 0.30 })];
  const quotes = { AAPL: { price: 120, previousClose: 119, currency: "USD" } };
  const r = computePortfolio(pf, txs, quotes, {}); // no FX quotes
  assert.equal(r.holdings[0].fxStale, true);
  near(r.totals.valueBase, 10 * 120 * 0.3, 0.5); // 360
});

test("allocation breakdowns sum and percentages are correct", () => {
  const holdings = [
    { assetType: "Equity", marketValueBase: 600 },
    { assetType: "Bond", marketValueBase: 400 },
  ];
  const alloc = allocationByAssetType(holdings);
  assert.equal(alloc[0].value + alloc[1].value, 1000);
  const pct = allocationPctByAssetType(holdings);
  near(pct.find((x) => x.name === "Equity").pct, 60);
  near(pct.find((x) => x.name === "Bond").pct, 40);
});

test("benchmarkComparison computes alpha", () => {
  const c = benchmarkComparison(12.5, { changePercent: 8.0 });
  assert.equal(c.portfolioReturnPct, 12.5);
  assert.equal(c.benchmarkReturnPct, 8.0);
  assert.equal(c.alpha, 4.5);
});

test("computeRebalance flags drift beyond threshold with TRIM/ADD", () => {
  const holdings = [
    { assetType: "Equity", marketValueBase: 800 }, // 80%
    { assetType: "Bond", marketValueBase: 200 }, // 20%
  ];
  const targets = { Equity: 50, Bond: 20, Crypto: 30 };
  const rb = computeRebalance(holdings, targets, 5);
  const eq = rb.rows.find((r) => r.assetType === "Equity");
  const bond = rb.rows.find((r) => r.assetType === "Bond");
  const crypto = rb.rows.find((r) => r.assetType === "Crypto");
  assert.equal(eq.action, "TRIM"); // 80% vs 50% target, +30 drift
  near(eq.drift, 30);
  near(eq.amountBase, 300); // 800 - 50% of 1000
  assert.equal(bond.action, "HOLD"); // exactly on target, drift 0
  assert.equal(crypto.action, "ADD"); // 0% vs 30% target
  assert.equal(rb.breaches, 2);
  assert.equal(rb.targetSum, 100);
});

// ---------------------------------------------------------------------------
// Advanced analytics
// ---------------------------------------------------------------------------
import {
  sectorAllocation,
  dividendCalendar,
  diversificationScore,
  analystConsensus,
  strengthsWeaknesses,
} from "../src/features/portfolios/utils/finance.js";

test("sectorAllocation groups by fundamentals sector with asset-type fallback", () => {
  const holdings = [
    { ticker: "AAPL", assetType: "Equity", marketValueBase: 600 },
    { ticker: "JPM", assetType: "Equity", marketValueBase: 300 },
    { ticker: "BTC-USD", assetType: "Crypto", marketValueBase: 100 },
  ];
  const fund = { AAPL: { sector: "Technology" }, JPM: { sector: "Financials" } };
  const s = sectorAllocation(holdings, fund);
  assert.equal(s[0].name, "Technology");
  near(s.find((x) => x.name === "Technology").pct, 60);
  near(s.find((x) => x.name === "Financials").pct, 30);
  assert.ok(s.find((x) => x.name === "Crypto")); // fallback from asset type
});

test("dividendCalendar distributes annual income across 12 months (sum preserved)", () => {
  const holdings = [{ ticker: "AAPL", assetType: "Equity", annualDividendBase: 400, marketValueBase: 10000 }];
  const fund = { AAPL: { frequency: 4, exDividendDate: "2024-02-15" } };
  const cal = dividendCalendar(holdings, fund, { start: "2024-01-01", monthsAhead: 12 });
  assert.equal(cal.length, 12);
  const total = cal.reduce((s, m) => s + m.amount, 0);
  near(total, 400, 0.5); // quarterly: 4 payments of 100
  const paidMonths = cal.filter((m) => m.amount > 0).length;
  assert.equal(paidMonths, 4);
});

test("diversificationScore: concentrated portfolio scores low, balanced scores high", () => {
  const concentrated = diversificationScore(
    [{ assetType: "Equity", marketValueBase: 950 }, { assetType: "Equity", marketValueBase: 50 }],
    [{ name: "Tech", pct: 95 }]
  );
  const balanced = diversificationScore(
    [
      { assetType: "Equity", marketValueBase: 200 },
      { assetType: "Bond", marketValueBase: 200 },
      { assetType: "Equity", marketValueBase: 200 },
      { assetType: "Mutual Fund", marketValueBase: 200 },
      { assetType: "Crypto", marketValueBase: 200 },
    ],
    [{ name: "Tech", pct: 25 }, { name: "Financials", pct: 25 }, { name: "Energy", pct: 25 }, { name: "Health", pct: 25 }]
  );
  assert.ok(concentrated.score < balanced.score, `${concentrated.score} < ${balanced.score}`);
  assert.ok(balanced.score >= 65);
  assert.ok(["A", "B", "C", "D", "E"].includes(balanced.grade));
});

test("analystConsensus aggregates buy/hold/sell and derives a label", () => {
  const holdings = [
    { ticker: "AAPL", name: "Apple", marketValueBase: 1000 },
    { ticker: "XYZ", name: "No coverage", marketValueBase: 500 },
  ];
  const fund = {
    AAPL: { recommendationKey: "buy", recommendationMean: 1.8, analyst: { strongBuy: 10, buy: 8, hold: 2, sell: 0, strongSell: 0 } },
  };
  const c = analystConsensus(holdings, fund);
  assert.equal(c.covered, 1);
  assert.equal(c.agg.total, 20);
  near(c.agg.buyPct, 90);
  assert.equal(c.agg.label, "Buy"); // mean 1.8 -> Buy
});

test("analystConsensus returns empty aggregate with no coverage", () => {
  const c = analystConsensus([{ ticker: "X", name: "X", marketValueBase: 100 }], {});
  assert.equal(c.agg.total, 0);
  assert.equal(c.agg.label, "No coverage");
});

test("strengthsWeaknesses returns translation keys for concentration & yield", () => {
  const sw = strengthsWeaknesses({
    totals: { dividendYieldPct: 4.2, unrealizedPct: 12 },
    sectorAlloc: [{ name: "Technology", pct: 65 }],
    diversification: { score: 40, maxHoldingPct: 55 },
    consensus: { agg: { total: 0 } },
    holdings: [{ priceAvailable: true }],
  });
  assert.ok(sw.risks.some((r) => r.key === "swHighSectorConcentration"));
  assert.ok(sw.risks.some((r) => r.key === "swConcentratedPosition"));
  assert.ok(sw.strengths.some((s) => s.key === "swStrongYield"));
});

test("computePortfolio falls back to cost basis when a quote is missing (no zero-collapse)", () => {
  const pf = { id: "p", name: "x", baseCurrency: "USD" };
  const txs = [
    tx({ portfolioId: "p", assetType: "Equity", ticker: "AAA", quantity: 10, purchasePrice: 50, currency: "USD", fxRate: 1 }),
    tx({ portfolioId: "p", assetType: "Equity", ticker: "BBB", quantity: 5, purchasePrice: 20, currency: "USD", fxRate: 1 }),
  ];
  // Only AAA has a live quote; BBB must fall back to its cost basis (5*20=100).
  const quotes = { AAA: { price: 60, previousClose: 59, currency: "USD" } };
  const r = computePortfolio(pf, txs, quotes, {});
  const bbb = r.holdings.find((h) => h.ticker === "BBB");
  assert.equal(bbb.estimated, true);
  assert.equal(bbb.priceAvailable, false);
  near(bbb.marketValueBase, 100); // cost-basis fallback, not 0
  near(bbb.unrealizedBase, 0);
  // Total stays meaningful: AAA 600 + BBB 100 = 700 (never collapses to 600+0 via NaN).
  near(r.totals.valueBase, 700);
});

test("computePortfolio honors a manual avg-cost override (re-bases cost, not price)", () => {
  const pf = { id: "p", name: "x", baseCurrency: "KWD" };
  const txs = [tx({ portfolioId: "p", assetType: "Equity", ticker: "KFH.KW", quantity: 100, purchasePrice: 0.5, currency: "KWD", fxRate: 1 })];
  // Live price present so we also confirm price is NOT touched by the override.
  const quotes = { "KFH.KW": { price: 0.8, previousClose: 0.79, currency: "KWD" } };
  const r = computePortfolio(pf, txs, quotes, {}, { "p:KFH.KW": 0.6 });
  const h = r.holdings[0];
  near(h.avgCostAsset, 0.6);
  near(h.costBasisBase, 60); // 0.6 * 100
  near(h.currentPriceAsset, 0.8); // live price untouched by the cost override
  near(h.marketValueBase, 80); // 0.8 * 100
  near(h.unrealizedBase, 20); // 80 - 60
});

test("fallback keeps market price null (no mirroring) while value uses cost basis", () => {
  const pf = { id: "p", name: "x", baseCurrency: "USD" };
  const txs = [tx({ portfolioId: "p", assetType: "Equity", ticker: "NOQUOTE", quantity: 4, purchasePrice: 25, currency: "USD", fxRate: 1 })];
  const r = computePortfolio(pf, txs, {}, {});
  const h = r.holdings[0];
  assert.equal(h.currentPriceAsset, null); // not mirrored from avg cost
  assert.equal(h.estimated, true);
  near(h.marketValueBase, 100); // cost-basis weight for charts
});

// ---------------------------------------------------------------------------
// Combined-view currency conversion (global currency dropdown)
// ---------------------------------------------------------------------------
import { convertResultToCurrency } from "../src/features/portfolios/utils/finance.js";

test("convertResultToCurrency applies the live cross-rate (not a flat 1:1)", () => {
  const usdResult = {
    portfolioId: "ibkr",
    baseCurrency: "USD",
    holdings: [{ ticker: "MSFT", marketValueBase: 415000, costBasisBase: 400000, unrealizedBase: 15000, dayChangeBase: 2000, annualDividendBase: 1000, realizedBase: 0 }],
    totals: { valueBase: 415000, costBase: 400000, unrealizedBase: 15000, unrealizedPct: 3.75, dayChangeBase: 2000, dayChangePct: 0.48, annualDividendBase: 1000, realizedBase: 0, dividendYieldPct: 0.24 },
  };
  const fxQuotes = { "USDKWD=X": { price: 0.3087 } };
  const k = convertResultToCurrency(usdResult, "KWD", fxQuotes);
  assert.equal(k.baseCurrency, "KWD");
  assert.equal(k.fxConverted, true);
  near(k.totals.valueBase, 415000 * 0.3087, 0.5); // 128,110.5 KWD — converted, not flat
  near(k.holdings[0].marketValueBase, 415000 * 0.3087, 0.5);
  assert.equal(k.totals.unrealizedPct, 3.75); // ratio unchanged by currency
});

test("convertResultToCurrency flags fxConverted=false when the pair is missing", () => {
  const r = { portfolioId: "p", baseCurrency: "USD", holdings: [], totals: { valueBase: 1000, costBase: 1000, unrealizedBase: 0, dayChangeBase: 0, annualDividendBase: 0, realizedBase: 0 } };
  const out = convertResultToCurrency(r, "EUR", {}); // no FX
  assert.equal(out.fxConverted, false);
});

test("convertResultToCurrency resolves via the inverse pair too", () => {
  const r = { portfolioId: "p", baseCurrency: "USD", holdings: [], totals: { valueBase: 1000, costBase: 1000, unrealizedBase: 0, dayChangeBase: 0, annualDividendBase: 0, realizedBase: 0 } };
  const out = convertResultToCurrency(r, "KWD", { "KWDUSD=X": { price: 3.2394 } });
  assert.equal(out.fxConverted, true);
  near(out.totals.valueBase, 1000 / 3.2394, 0.5);
});

test("resolveFxRate triangulates via USD when no direct cross exists (KWD->SAR)", () => {
  const fx = { "KWDUSD=X": { price: 3.2373 }, "USDSAR=X": { price: 3.7547 } };
  const r = resolveFxRate("KWD", "SAR", fx); // = (KWD->USD) / (SAR->USD)
  near(r, 3.2373 / (1 / 3.7547), 0.01); // ≈ 12.16 SAR per KWD
});
