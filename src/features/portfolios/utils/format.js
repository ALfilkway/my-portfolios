// format.js — display formatting helpers (currency, percent, dates).

const CCY_DECIMALS = { KWD: 3, BHD: 3, OMR: 3, JPY: 0 };

// --- Privacy Mode -----------------------------------------------------------
// A module-level flag masks every ABSOLUTE currency amount (formatCurrency /
// formatSigned) while leaving percentages, quantities, and charts untouched.
// MyPortfolios calls setPrivacyMode(flag) during render, so toggling the React
// state re-renders all children which then re-read the flag synchronously.
let _privacy = false;
const MASK = "••••••";
export function setPrivacyMode(on) { _privacy = !!on; }
export function isPrivacyMode() { return _privacy; }

export function formatCurrency(value, currency = "", opts = {}) {
  if (value == null || !isFinite(value)) return "—";
  // Resolve the currency defensively: a missing/blank code must NOT silently
  // fall back to a misleading "$" — format as a plain number instead.
  const ccy = typeof currency === "string" && currency.trim() ? currency.trim() : null;
  if (_privacy) return ccy ? `${ccy} ${MASK}` : MASK;
  if (!ccy) {
    return new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  }
  const dp = CCY_DECIMALS[ccy] ?? 2;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: ccy,
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    }).format(value);
  } catch {
    // Fallback for non-ISO codes.
    return `${ccy} ${value.toFixed(dp)}`;
  }
}

export function formatNumber(value, dp = 2) {
  if (value == null || !isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  }).format(value);
}

export function formatPercent(value, dp = 2) {
  if (value == null || !isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(dp)}%`;
}

export function formatSigned(value, currency, dp) {
  if (value == null || !isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatCurrency(Math.abs(value), currency, { dp })}`;
}

export function pnlClass(value) {
  if (value > 0) return "text-emerald-600";
  if (value < 0) return "text-rose-500";
  return "text-slate-500";
}

export function formatDate(d) {
  if (!d) return "—";
  const date = new Date(d);
  return isNaN(date) ? "—" : date.toISOString().slice(0, 10);
}
