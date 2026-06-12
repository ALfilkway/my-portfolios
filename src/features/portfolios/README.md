# MyPortfolios — Setup & File Placement

Production-ready multi-currency portfolio dashboard for a React SPA on Netlify.
JavaScript/JSX, Tailwind CSS, Recharts, localStorage persistence, and a Netlify
Function proxy for Yahoo Finance.

## File map

```
netlify/
  functions/
    quote.js                      # Yahoo Finance proxy (crumb+cookie, v7 → v8 fallback)
src/
  features/
    portfolios/
      MyPortfolios.jsx            # ← mount this component
      hooks/
        useLocalStorage.js
        usePortfolioData.js       # portfolios + transactions CRUD, import/export
        useQuotes.js              # live quotes + FX + benchmarks, manual/auto refresh
      services/
        quoteService.js           # client wrapper around /.netlify/functions/quote
      utils/
        finance.js                # cost-averaging, P&L, FX, dividends, benchmark (pure)
        format.js                 # currency/percent formatting
      components/
        MetricsSummary.jsx
        AllocationCharts.jsx
        InvestmentsTable.jsx
        TransactionForm.jsx
        DividendTracker.jsx
        BenchmarkComparison.jsx
      data/
        seed.js                   # sample portfolios/transactions + enums
      README.md
```

Copy `netlify/` to your repo root (merge if it exists) and `src/features/portfolios/`
into your `src/`.

## Install dependencies

```bash
npm install recharts
```

React 17+ and Tailwind must already be configured. No other runtime deps.

## Mount the dashboard

```jsx
import MyPortfolios from "./features/portfolios/MyPortfolios";

export default function App() {
  return <MyPortfolios />;
}
```

## Netlify configuration

`netlify.toml` at repo root (create or merge):

```toml
[build]
  functions = "netlify/functions"

[dev]
  framework = "#auto"
```

The function uses the global `fetch` (Node 18+). Set the runtime in Netlify if
needed:

```toml
[functions]
  node_bundler = "esbuild"
```

Local dev: run `netlify dev` (not plain `vite`/`react-scripts`) so the
`/.netlify/functions/quote` route is served. The client calls that relative path,
so no CORS or API keys are required.

## How it works

- **Quotes:** `quote.js` acquires a Yahoo cookie+crumb (cached ~25 min in the warm
  container), calls `/v7/finance/quote` for price / previous close / currency /
  dividend rate, and falls back to `/v8/finance/chart` for any symbol Yahoo blocks
  on v7. Per-symbol errors are returned, not thrown.
- **FX:** foreign holdings convert to each portfolio's base currency using live
  `USDKWD=X`-style quotes; if a pair is unavailable it falls back to the
  transaction's recorded FX rate and flags `fxStale`.
- **Math:** `finance.js` is pure and unit-tested — weighted-average cost (fees
  capitalized), realized P&L on SELL rows, unrealized P&L, daily change, and
  estimated annual dividends, all in base currency.
- **Persistence:** everything lives in `localStorage` (`myportfolios.*` keys) and
  syncs across tabs. Use the Export/Import buttons for JSON backup/restore.

## Currency notes

- Add a SELL transaction (Side = Sell) to realize gains; cost basis reduces by the
  average cost of the sold units.
- `FX → Base` on the form is the asset→base rate at purchase time, used to lock in
  cost basis; live FX drives current valuation.
- The "All Portfolios" view converts each portfolio's base into a chosen display
  currency via live base-to-base FX. A single-portfolio view shows native currency.

## Benchmark

`SPY` (and `^KWSE`) are fetched alongside assets. The comparison bar shows total
unrealized return vs. the benchmark's latest move. For period-matched comparison,
feed historical returns into `benchmarkComparison(portfolioReturnPct, { ... })`.

## Advanced features

### Portfolio Heatmap (`components/PortfolioHeatmap.jsx`)
A Recharts `Treemap` where each box's **area is proportional to the holding's weight**
(market value in display currency) and its **color encodes the daily move** — green for
gains, red for losses, intensity scaled to ±3%. Holdings without a live quote render
grey. Hover shows ticker, value, and today's change.

### Smart Rebalancing Alerts (`components/RebalancingAlerts.jsx`)
Compares the current allocation by asset type against editable **target weights**
(stored in `localStorage`, default Equity 50 / Bond 20 / Mutual Fund 15 / Crypto 10 /
Other 5). Any class whose drift exceeds **±5%** is flagged with a `TRIM` (overweight) or
`ADD` (underweight) action and the base-currency trade size needed to return to target.
Targets are editable inline; a warning shows if they don't sum to 100%. Logic lives in
`computeRebalance()` in `utils/finance.js`. Change the threshold by passing a third arg.

## Testing

```bash
npm test          # runs node --test on test/finance.test.js (no extra deps)
```

13 cases cover rounding, weighted-average cost with fees, realized P&L on sells, FX
basis conversion, valuation/dividends, FX resolution, portfolio roll-up, allocation
percentages, benchmark alpha, and rebalancing drift. Requires Node 18+ and the
`"type": "module"` package.json (Vite-style, included).

## Dependencies

`package.json` pins `recharts@2.15.0` alongside React 18. If you already have a
`package.json`, just add `"recharts": "2.15.0"` and the `"test": "node --test"` script.

## Advanced analytics suite (bottom of dashboard)

A second serverless function, `netlify/functions/fundamentals.js`, pulls slow-moving
per-ticker data from Yahoo's `quoteSummary` (assetProfile sector, recommendationTrend,
financialData, summaryDetail/calendarEvents). It's cached 6h client-side
(`useFundamentals`) and is fully independent of the fast quote path — price data never
waits on it. Eight widgets consume it (all in `components/analytics/`):

- **AssetClassDonut** — clean donut of asset-class split with centered total.
- **SectorAllocation** — horizontal bar of market-sector exposure (real Yahoo sectors;
  asset-type fallback for crypto/bonds/funds/unclassified).
- **IncomeCalendar** — 12-month dividend forecast. *Estimated*: Yahoo gives an annual
  rate + ex-date, so each holding's annual income is distributed by payment frequency.
- **IncomeGoalProgress** — progress bar vs. an editable annual income target
  (persisted in `localStorage`, included in export/import).
- **PortfolioHealthScore** — diversification score (0–100 + grade) from holding HHI,
  largest position/sector weight, and asset-class spread. Logic: `diversificationScore()`.
- **CompareWidget** — portfolio total return vs. S&P 500 / KWSE (index daily move as the
  live proxy; swap in period returns from historical data for exact matching).
- **AnalystConsensus** — aggregated Buy/Hold/Sell from `recommendationTrend` across
  covered holdings, with a per-name breakdown. Clean "no coverage" state otherwise.
- **StrengthsWeaknesses** — risks/strengths derived dynamically (sector concentration,
  single-name concentration, yield, drawdown, analyst caution, missing quotes).

The pure logic (`sectorAllocation`, `dividendCalendar`, `diversificationScore`,
`analystConsensus`, `strengthsWeaknesses`) lives in `utils/finance.js` and is unit-tested
(`npm test` — 19 cases total).

### Data honesty
Sector and analyst consensus are **real** Yahoo `quoteSummary` data (when a symbol has
coverage). The income calendar is an **estimate** (distribution of the annual rate). The
health score and strengths/weaknesses are **heuristics** computed from your own holdings.

## Localization (English / Arabic)

`utils/i18n.js` holds the full EN/AR dictionary — every chart title, widget title,
metric label, control, status message, and the descriptive hover-tooltip text — plus
`makeT(lang)` (with `{var}` interpolation) and `isRTL(lang)`.

- A stylish **EN / AR toggle** sits in the top-right header (`lang` state in
  `MyPortfolios.jsx`); `lang` is passed to every widget.
- Arabic sets `dir="rtl"` on the dashboard root, flipping the whole layout.
- Every Recharts `<Tooltip content={<CustomTooltip />} />` renders the localized
  descriptive explanation (e.g. heatmap "Box size is the holding's weight; color is
  today's price move." / "حجم المربع يمثل وزن الأصل؛ واللون يمثل تغير السعر اليوم.").
- Dynamic strengths/weaknesses are returned by `finance.js` as `{ key, vars }` tokens
  and localized in the widget, so they translate fully (not just the headings).

Add a language by extending `DICT` in `i18n.js`; no component changes needed.
