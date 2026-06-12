// grades.js — pure, deterministic scoring for the "Alpha" features.
// Inputs come from the fundamentals proxy (trailingPE/forwardPE, returnOnEquity,
// recommendationMean, payoutRatio). All helpers return null/"—" when the data is
// absent (graceful blanks — common for Gulf/KWD tickers and crypto).

const LETTER_VALUE = { A: 5, B: 4, C: 3, D: 2, F: 1 };
const VALUE_LETTER = { 5: "A", 4: "B", 3: "C", 2: "D", 1: "F" };

// Accept a metric as a plain number OR a raw Yahoo field ({ raw: number }) so
// grades render whether fundamentals arrive normalized or raw.
function numLike(v) {
  if (v == null) return null;
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v === "object" && v.raw != null) { const n = Number(v.raw); return isFinite(n) ? n : null; }
  const n = Number(v);
  return isFinite(n) ? n : null;
}

export const GRADE_COLORS = {
  A: "#16a34a",
  B: "#65a30d",
  C: "#f59e0b",
  D: "#ea580c",
  F: "#dc2626",
  "—": "#94a3b8",
};

// Valuation grade from P/E (forward preferred, else trailing).
// Spec: P/E < 15 = A, 15–25 = B, > 25 = C. Extended with D/F for extremes.
export function valuationGrade(fund) {
  const fwd = numLike(fund && fund.forwardPE);
  const pe = fwd != null ? fwd : numLike(fund && fund.trailingPE);
  if (pe == null || !isFinite(pe)) return null;
  if (pe <= 0) return "F"; // negative earnings
  if (pe < 15) return "A";
  if (pe <= 25) return "B";
  if (pe <= 40) return "C";
  return "D";
}

// Profitability grade from Return on Equity (fraction, e.g. 0.31 = 31%).
export function profitabilityGrade(fund) {
  const roe = numLike(fund && fund.returnOnEquity);
  if (roe == null || !isFinite(roe)) return null;
  if (roe >= 0.2) return "A";
  if (roe >= 0.12) return "B";
  if (roe >= 0.05) return "C";
  if (roe >= 0) return "D";
  return "F";
}

// Combined health grade: average of valuation + profitability when both exist,
// else whichever is available. Returns { overall, valuation, profitability, pe, roe }.
export function healthGrade(fund) {
  const v = valuationGrade(fund);
  const p = profitabilityGrade(fund);
  let overall = null;
  const vals = [v, p].filter(Boolean).map((g) => LETTER_VALUE[g]);
  if (vals.length) {
    const avg = Math.round(vals.reduce((s, n) => s + n, 0) / vals.length);
    overall = VALUE_LETTER[Math.max(1, Math.min(5, avg))];
  }
  return {
    overall: overall || "—",
    valuation: v || "—",
    profitability: p || "—",
    pe: numLike(fund && fund.forwardPE) != null ? numLike(fund && fund.forwardPE) : numLike(fund && fund.trailingPE),
    roe: numLike(fund && fund.returnOnEquity),
  };
}

// Technical momentum grade from the 7-day price sparkline — the fallback when no
// fundamentals (P/E, ROE) exist (Gulf equities, crypto). Maps trend % to A–F.
export function momentumGrade(spark) {
  if (!Array.isArray(spark) || spark.length < 2) return null;
  const first = Number(spark[0]);
  const last = Number(spark[spark.length - 1]);
  if (!isFinite(first) || first === 0 || !isFinite(last)) return null;
  const chg = ((last - first) / Math.abs(first)) * 100;
  let letter;
  if (chg >= 5) letter = "A";
  else if (chg >= 1) letter = "B";
  else if (chg > -1) letter = "C";
  else if (chg >= -5) letter = "D";
  else letter = "F";
  return { letter, chg: Math.round(chg * 10) / 10 };
}

// Resolve a displayable grade for ANY ticker: fundamental health grade when P/E or
// ROE is available, else a technical momentum grade from the sparkline, so every
// holding shows a letter (only blank '—' when there is no data at all).
export function resolveStockGrade(fund, spark) {
  const h = healthGrade(fund || {});
  if (h.overall !== "—") return { ...h, source: "fundamental" };
  const m = momentumGrade(spark);
  if (m) return { overall: m.letter, valuation: "—", profitability: "—", pe: null, roe: null, source: "momentum", chg: m.chg };
  return { overall: "—", valuation: "—", profitability: "—", pe: null, roe: null, source: "none" };
}

// Dividend safety from payout ratio (preferred) or yield heuristic.
// Returns { score 0–100, label, tone } or null when the holding pays no dividend.
export function dividendSafety(fund, yieldFraction) {
  const y = numLike(fund && fund.dividendYield) != null ? numLike(fund && fund.dividendYield) : yieldFraction;
  if (!y || y <= 0) return null; // no dividend -> nothing to score
  const p = numLike(fund && fund.payoutRatio);
  let score;
  if (p != null && isFinite(p)) {
    if (p <= 0) score = 70; // buybacks / odd data
    else if (p <= 0.4) score = 92;
    else if (p <= 0.6) score = 78;
    else if (p <= 0.8) score = 58;
    else if (p <= 1) score = 38;
    else score = 18; // paying out more than it earns
  } else {
    // No payout ratio: infer from yield magnitude (very high yield = riskier).
    const pct = y * 100;
    if (pct < 2) score = 80;
    else if (pct < 4) score = 72;
    else if (pct < 6) score = 58;
    else if (pct < 8) score = 42;
    else score = 28;
  }
  const tone = score >= 75 ? "safe" : score >= 50 ? "moderate" : "risk";
  return { score, tone };
}

// Analyst sentiment from Yahoo recommendationMean (1=Strong Buy … 5=Strong Sell).
// Returns { mean, fraction 0–1 (1=Strong Buy), labelKey, color } or null.
export function sentiment(mean) {
  if (mean == null || !isFinite(mean)) return null;
  const m = Math.max(1, Math.min(5, mean));
  const fraction = (5 - m) / 4; // 0 = strong sell, 1 = strong buy
  let labelKey;
  if (m <= 1.5) labelKey = "sentStrongBuy";
  else if (m <= 2.5) labelKey = "sentBuy";
  else if (m <= 3.5) labelKey = "sentHold";
  else if (m <= 4.5) labelKey = "sentSell";
  else labelKey = "sentStrongSell";
  const color = fraction >= 0.6 ? "#16a34a" : fraction >= 0.4 ? "#f59e0b" : "#dc2626";
  return { mean: Math.round(m * 100) / 100, fraction, labelKey, color };
}
