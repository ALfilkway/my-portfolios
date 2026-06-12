# 💼 My Portfolios — Multi-Currency Wealth Dashboard

A polished, single-page **wealth management dashboard** for tracking equities, bonds, mutual funds, and crypto across multiple brokers and currencies. Built with **React (Vite)** on the front end and **Netlify serverless functions** as a thin, cookie-free proxy to live market data.

Designed for Gulf + global investors: portfolios can be denominated in **KWD, USD, EUR, GBP, SAR, or AED**, and every value is FX-converted to a single display currency in real time.

> _Soft UI design language · fully bilingual (English / العربية) with RTL · three professional themes._

---

## ✨ Key Features

| | Feature | Description |
|---|---|---|
| 💱 | **Multi-currency engine** | Live FX conversion (KWD ⇄ USD ⇄ EUR …) with USD-pivot triangulation and sub-unit normalization (fils, pence). |
| 📊 | **Dynamic portfolio management** | Create, edit, and delete portfolios on the fly — each with its own name and base currency. Persisted to `localStorage`. |
| 🎯 | **Stock Health Grades (A–F)** | Fundamental grade from P/E + ROE, with an automatic **technical-momentum fallback** (7-day trend) so every ticker — including Gulf equities and crypto — gets a grade. |
| 🧭 | **Analyst Sentiment Gauges** | A value-weighted Buy / Hold / Sell consensus plus a semicircle sentiment gauge driven by analyst recommendation means. |
| 🔥 | **Portfolio heatmap & rebalancing** | Treemap weighted by position size and colored by P/L, plus smart drift alerts vs. target allocations. |
| 📈 | **Advanced analytics** | Sector allocation, dividend calendar & income goals, diversification (HHI) scoring, benchmark comparison, and data-driven "intelligence" footnotes. |
| 🎨 | **3 Pro themes** | **Light** (Soft UI), **Dim / Midnight**, and **Contrast Dark** (gold accent) — switchable instantly and remembered across sessions. |
| 🔒 | **Privacy mode** | One click masks every absolute currency value (`KWD ••••••`) while keeping percentages and charts visible — perfect for screen-sharing. |
| 📤 | **Excel & JSON export** | One-click backup to JSON, or a formatted multi-sheet **`.xlsx`** report (Summary · Transactions · Holdings · Allocations) via SheetJS. |
| 🌍 | **Full EN / AR localization** | Every label, tooltip, chart axis, and footnote is translated, with a right-to-left-aware layout. |

---

## 🛠️ Tech Stack

- **Frontend:** React 18 + Vite, Tailwind CSS (Soft UI tokens), Recharts
- **Backend:** Netlify Functions (CommonJS) — a cookie-free proxy over Yahoo Finance's chart + quoteSummary endpoints
- **Data:** Live quotes, FX pairs, fundamentals, and analyst trends; relational state (Portfolios ↔ Transactions) in `localStorage`
- **Tooling:** `node --test` unit tests, ESM throughout

---

## 🚀 Getting Started

### Prerequisites
- **Node.js ≥ 18**
- **Netlify CLI** (installed automatically as a dev dependency)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/my-portfolios.git
cd my-portfolios

# 2. Install dependencies (includes netlify-cli, vite, recharts, xlsx)
npm install

# 3. Start the dev server (Vite + serverless functions on http://localhost:8888)
npm run dev
```

Then open **http://localhost:8888** in your browser.

> ⚠️ Use `npm run dev` (which runs `netlify dev`), **not** `npm run dev:vite`. The serverless functions in `serverless/` only run under Netlify Dev — that's what powers live quotes, FX, and fundamentals.

### Available Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Netlify Dev — Vite app **+** serverless functions (recommended) |
| `npm run dev:vite` | Vite only (UI loads, but no live market data) |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm test` | Run the finance/unit test suite (`node --test`) |

---

## 🧱 Project Structure

```
MyPortfolios/
├── index.html                  # Global styles + 3-theme CSS variable system
├── netlify.toml                # Netlify config (functions dir = serverless/)
├── serverless/                 # 🔌 Backend — Netlify Functions (CommonJS)
│   ├── quote.js                #    Live quotes + FX + sparklines (v8 chart)
│   ├── fundamentals.js         #    Sector, P/E, ROE, analyst trend (v10)
│   └── package.json            #    { "type": "commonjs" }
└── src/
    ├── index.jsx               # React entry
    └── features/portfolios/
        ├── MyPortfolios.jsx     # Dashboard container (themes, privacy, wiring)
        ├── components/          # Table, charts, heatmap, modals, analytics
        ├── hooks/               # useQuotes, useFundamentals, usePortfolioData
        ├── services/            # quoteService, fundamentalsService (fetch layer)
        ├── utils/               # finance.js (pure math), grades.js, format.js, i18n.js
        └── data/                # seed portfolios & transactions
```

---

## 📐 Architecture in One Line

A **Vite/React SPA** handles all UI, state, and financial math (pure, unit-tested functions in `utils/finance.js`); a set of **stateless Netlify Functions** in `serverless/` proxy Yahoo Finance so the browser never deals with cookies, crumbs, or CORS. The frontend talks to them via a relative `/.netlify/functions/*` path that Vite proxies to the local Netlify Dev server.

---

## 📄 License

Private project — shared for review. © 2026.
