// excelExport.js — Professional multi-sheet Excel report via SheetJS (xlsx).
//
// Per request: SheetJS is imported STATICALLY at the top so the `XLSX` object is
// always in local scope (no dynamic-import / scope issues). A CDN fallback kicks
// in only if the bundled copy is somehow unavailable at runtime, so the user can
// always export. Pure utility — owns sheet layout, localized headers, per-cell
// number formats (currency-precision aware), column widths, and a frozen header.
import * as XLSXStatic from "xlsx";

// CJS↔ESM interop: the real module may sit under `.default`. Pick whichever
// actually exposes `utils`. This is the primary, synchronous, bundled path.
const BUNDLED =
  XLSXStatic && XLSXStatic.utils
    ? XLSXStatic
    : XLSXStatic && XLSXStatic.default && XLSXStatic.default.utils
    ? XLSXStatic.default
    : XLSXStatic;

// ---- CDN fallback (only used if the bundled copy is missing utils) ----------
const CDN_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
let _cdnPromise = null;
function loadFromCDN() {
  if (typeof window !== "undefined" && window.XLSX && window.XLSX.utils) return Promise.resolve(window.XLSX);
  if (_cdnPromise) return _cdnPromise;
  _cdnPromise = new Promise((resolve, reject) => {
    if (typeof document === "undefined") { reject(new Error("XLSX unavailable (no DOM for CDN fallback)")); return; }
    const s = document.createElement("script");
    s.src = CDN_URL;
    s.async = true;
    s.onload = () => (window.XLSX && window.XLSX.utils ? resolve(window.XLSX) : reject(new Error("XLSX loaded from CDN but utils missing")));
    s.onerror = () => reject(new Error("Failed to load XLSX from CDN"));
    document.head.appendChild(s);
  });
  return _cdnPromise;
}

// Resolve a working XLSX object: prefer the bundled import, then a global, then CDN.
async function getXLSX() {
  if (BUNDLED && BUNDLED.utils) return BUNDLED;
  if (typeof window !== "undefined" && window.XLSX && window.XLSX.utils) return window.XLSX;
  return loadFromCDN();
}

const CCY_DP = { KWD: 3, BHD: 3, OMR: 3, JPY: 0 };
const dp = (c) => (CCY_DP[c] != null ? CCY_DP[c] : 2);
const moneyFmt = (n) => `#,##0.${"0".repeat(n)};[Red]-#,##0.${"0".repeat(n)}`;
const PCT_FMT = "0.00%";

function num(v) {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function colLetter(i) {
  let s = "";
  i += 1;
  while (i > 0) {
    const r = (i - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
}

// Build a worksheet from object rows mapped through column descriptors.
function buildSheet(XLSX, rows, columns, totalRow) {
  const header = columns.map((c) => c.header);
  const body = rows.map((r) => columns.map((c) => c.get(r)));
  const aoa = [header, ...body];
  if (totalRow) aoa.push(columns.map((c) => (c.total ? c.total(totalRow) : "")));
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = columns.map((c) => ({ wch: c.width || 14 }));
  ws["!freeze"] = { xSplit: 0, ySplit: 1, topLeftCell: "A2", activePane: "bottomLeft", state: "frozen" };

  const lastRow = aoa.length;
  for (let ci = 0; ci < columns.length; ci++) {
    const col = columns[ci];
    if (!col.money && !col.pct) continue;
    const letter = colLetter(ci);
    for (let ri = 2; ri <= lastRow; ri++) {
      const cell = ws[`${letter}${ri}`];
      if (!cell || cell.t !== "n") continue;
      if (col.pct) cell.z = PCT_FMT;
      else {
        const srcRow = ri <= rows.length + 1 ? rows[ri - 2] : totalRow;
        const ccy = col.ccy ? col.ccy(srcRow || {}) : null;
        cell.z = moneyFmt(dp(ccy));
      }
    }
  }
  return ws;
}

const FALLBACK = {
  summary: "Summary", transactions: "Transactions", holdings: "Current Holdings", allocations: "Allocations",
  portfolio: "Portfolio", baseCurrency: "Base Currency", marketValue: "Market Value", costBasis: "Cost Basis",
  unrealized: "Unrealized P&L", unrealizedPct: "Unrealized %", dayChange: "Day Change", annualDividend: "Annual Dividend",
  grandTotal: "TOTAL", ticker: "Ticker", name: "Name", side: "Side", date: "Date", qty: "Qty", price: "Price",
  currency: "Currency", fees: "Fees", total: "Total", broker: "Broker", type: "Type", avgCost: "Avg Cost",
  assetClass: "Asset Class", currentPct: "Current %", targetPct: "Target %", driftPct: "Drift %",
};

export async function exportToExcel(report, filename = "myportfolios-report.xlsx") {
  const XLSX = await getXLSX();
  if (!XLSX || !XLSX.utils) throw new Error("XLSX is not available (bundle + CDN both failed)");

  const L = { ...FALLBACK, ...(report.labels || {}) };
  const wb = XLSX.utils.book_new();
  wb.Props = { Title: (report.meta && report.meta.appTitle) || "My Portfolios", CreatedDate: new Date() };
  const pct100 = (v) => (num(v) == null ? null : num(v) / 100);

  // -- Sheet 1: Summary --------------------------------------------------------
  const sumCols = [
    { header: L.portfolio, get: (r) => r.portfolio, width: 26 },
    { header: L.baseCurrency, get: (r) => r.baseCurrency, width: 12 },
    { header: L.marketValue, get: (r) => num(r.value), money: true, ccy: (r) => r.baseCurrency, width: 16, total: (g) => num(g.value) },
    { header: L.costBasis, get: (r) => num(r.cost), money: true, ccy: (r) => r.baseCurrency, width: 16, total: (g) => num(g.cost) },
    { header: L.unrealized, get: (r) => num(r.unrealized), money: true, ccy: (r) => r.baseCurrency, width: 16, total: (g) => num(g.unrealized) },
    { header: L.unrealizedPct, get: (r) => pct100(r.unrealizedPct), pct: true, width: 13, total: (g) => pct100(g.unrealizedPct) },
    { header: L.dayChange, get: (r) => num(r.dayChange), money: true, ccy: (r) => r.baseCurrency, width: 14, total: (g) => num(g.dayChange) },
    { header: L.annualDividend, get: (r) => num(r.annualDividend), money: true, ccy: (r) => r.baseCurrency, width: 16, total: (g) => num(g.annualDividend) },
  ];
  const grand = report.grandTotal
    ? { portfolio: `${L.grandTotal} (${report.grandTotal.currency || ""})`, baseCurrency: report.grandTotal.currency, ...report.grandTotal }
    : null;
  XLSX.utils.book_append_sheet(wb, buildSheet(XLSX, report.summary || [], sumCols, grand), L.summary);

  // -- Sheet 2: Transactions ---------------------------------------------------
  const txCols = [
    { header: L.ticker, get: (r) => r.ticker, width: 12 },
    { header: L.name, get: (r) => r.name, width: 26 },
    { header: L.side, get: (r) => r.side, width: 8 },
    { header: L.date, get: (r) => r.date, width: 12 },
    { header: L.qty, get: (r) => num(r.qty), width: 10 },
    { header: L.price, get: (r) => num(r.price), money: true, ccy: (r) => r.currency, width: 14 },
    { header: L.currency, get: (r) => r.currency, width: 10 },
    { header: L.fees, get: (r) => num(r.fees), money: true, ccy: (r) => r.currency, width: 10 },
    { header: L.total, get: (r) => num(r.total), money: true, ccy: (r) => r.currency, width: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, buildSheet(XLSX, report.transactions || [], txCols, null), L.transactions);

  // -- Sheet 3: Current Holdings ----------------------------------------------
  const hCols = [
    { header: L.ticker, get: (r) => r.ticker, width: 12 },
    { header: L.name, get: (r) => r.name, width: 24 },
    { header: L.broker, get: (r) => r.broker, width: 20 },
    { header: L.type, get: (r) => r.type, width: 14 },
    { header: L.qty, get: (r) => num(r.qty), width: 10 },
    { header: L.avgCost, get: (r) => num(r.avgCost), money: true, ccy: (r) => r.avgCostCcy, width: 12 },
    { header: L.price, get: (r) => num(r.price), money: true, ccy: (r) => r.priceCcy, width: 12 },
    { header: L.marketValue, get: (r) => num(r.value), money: true, ccy: (r) => r.valueCcy, width: 16 },
    { header: L.unrealized, get: (r) => num(r.unrealized), money: true, ccy: (r) => r.valueCcy, width: 16 },
    { header: L.unrealizedPct, get: (r) => pct100(r.unrealizedPct), pct: true, width: 13 },
  ];
  XLSX.utils.book_append_sheet(wb, buildSheet(XLSX, report.holdings || [], hCols, null), L.holdings);

  // -- Sheet 4 (optional): Allocations ----------------------------------------
  if (report.allocations && report.allocations.length) {
    const aCols = [
      { header: L.assetClass, get: (r) => r.assetClass, width: 18 },
      { header: L.currentPct, get: (r) => pct100(r.currentPct), pct: true, width: 13 },
      { header: L.targetPct, get: (r) => pct100(r.targetPct), pct: true, width: 13 },
      { header: L.driftPct, get: (r) => pct100(r.driftPct), pct: true, width: 13 },
    ];
    XLSX.utils.book_append_sheet(wb, buildSheet(XLSX, report.allocations, aCols, null), L.allocations);
  }

  XLSX.writeFile(wb, filename);
}
