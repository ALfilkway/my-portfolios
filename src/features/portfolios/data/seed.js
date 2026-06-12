// seed.js — initial sample data. Demonstrates KWD-base portfolios holding both
// local (KFH.KW) and foreign (AAPL/MSFT, USD) assets so FX conversion is visible.

export const BASE_CURRENCIES = ["KWD", "USD", "EUR", "GBP", "SAR", "AED"];
export const ASSET_TYPES = ["Equity", "Bond", "Mutual Fund", "Crypto", "Other"];

// Target allocation (%) by asset type, used by Smart Rebalancing Alerts.
export const defaultTargets = {
  Equity: 50,
  Bond: 20,
  "Mutual Fund": 15,
  Crypto: 10,
  Other: 5,
};

let _id = 0;
export const uid = (prefix = "id") =>
  `${prefix}_${Date.now().toString(36)}_${(_id++).toString(36)}`;

export const seedPortfolios = [
  { id: "pf_boubyan", name: "Boubyan Capital", baseCurrency: "KWD", description: "Local KWD brokerage account." },
  { id: "pf_zad", name: "ZAD Investment", baseCurrency: "KWD", description: "Mutual fund and local equity holdings." },
  { id: "pf_ibkr", name: "Interactive Brokers", baseCurrency: "USD", description: "Global multi-currency brokerage." },
];

// FX_Rate is asset->base at purchase time (e.g. 1 USD = 0.307 KWD).
export const seedTransactions = [
  { id: "tx_1", portfolioId: "pf_boubyan", assetType: "Equity", ticker: "KFH.KW", assetName: "Kuwait Finance House", side: "BUY", purchaseDate: "2024-02-12", quantity: 2000, purchasePrice: 0.72, currency: "KWD", fxRate: 1, fees: 5 },
  { id: "tx_2", portfolioId: "pf_boubyan", assetType: "Equity", ticker: "AAPL", assetName: "Apple Inc.", side: "BUY", purchaseDate: "2024-05-03", quantity: 30, purchasePrice: 183.5, currency: "USD", fxRate: 0.307, fees: 3 },
  { id: "tx_3", portfolioId: "pf_zad", assetType: "Mutual Fund", ticker: "VFINX", assetName: "Vanguard 500 Index", side: "BUY", purchaseDate: "2023-11-20", quantity: 25, purchasePrice: 410.2, currency: "USD", fxRate: 0.309, fees: 0 },
  { id: "tx_4", portfolioId: "pf_ibkr", assetType: "Equity", ticker: "MSFT", assetName: "Microsoft Corp.", side: "BUY", purchaseDate: "2024-01-09", quantity: 40, purchasePrice: 375.0, currency: "USD", fxRate: 1, fees: 1 },
  { id: "tx_5", portfolioId: "pf_ibkr", assetType: "Crypto", ticker: "BTC-USD", assetName: "Bitcoin USD", side: "BUY", purchaseDate: "2024-09-15", quantity: 0.15, purchasePrice: 58000, currency: "USD", fxRate: 1, fees: 10 },
];

// Default annual dividend-income goal (in the display currency).
export const DEFAULT_INCOME_TARGET = 1000;
