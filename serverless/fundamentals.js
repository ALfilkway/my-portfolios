// netlify/functions/fundamentals.js  (CommonJS — see netlify/functions/package.json {"type":"commonjs"})
// Per-symbol fundamentals (sector, analyst trend, dividend timing) from Yahoo's
// quoteSummary, which requires a cookie+crumb handshake. Output is the
// `{ fundamentals: { SYM: {...} }, errors: {} }` shape the frontend service reads
// via its `json.fundamentals` branch. Independent per symbol — a crumb failure
// degrades gracefully and never blocks the price path served by quote.js.
// No internal imports beyond Node 'https'.

const https = require("https");

// User-Agent is overridable via env (no hardcoded secrets; Yahoo needs no API key).
const UA =
  process.env.YF_USER_AGENT ||
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const MODULES = ["assetProfile", "summaryDetail", "calendarEvents", "recommendationTrend", "financialData", "defaultKeyStatistics"].join(",");
const REQ_TIMEOUT_MS = 8000;

let SESSION = { cookie: "", crumb: "", ts: 0 };
const SESSION_TTL = 25 * 60 * 1000;

function httpGetRaw(url, cookie) {
  return new Promise((resolve, reject) => {
    const headers = { "User-Agent": UA, Accept: "*/*", "Accept-Language": "en-US,en;q=0.9" };
    if (cookie) headers.Cookie = cookie;
    const req = https.get(url, { headers: headers }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode || 0, body: data, setCookie: res.headers["set-cookie"] || null }));
    });
    req.on("error", reject);
    req.setTimeout(REQ_TIMEOUT_MS, () => req.destroy(new Error("timeout")));
  });
}

async function ensureSession(force) {
  if (!force && SESSION.crumb && Date.now() - SESSION.ts < SESSION_TTL) return SESSION;
  const seed = await httpGetRaw("https://fc.yahoo.com/");
  const cookie = seed.setCookie && seed.setCookie[0] ? seed.setCookie[0].split(";")[0] : "";
  const cr = await httpGetRaw("https://query2.finance.yahoo.com/v1/test/getcrumb", cookie);
  const crumb = (cr.body || "").trim();
  if (!crumb || crumb.indexOf("<") !== -1) throw new Error("crumb_acquisition_failed");
  SESSION = { cookie: cookie, crumb: crumb, ts: Date.now() };
  return SESSION;
}

function num(node) {
  const raw = node && typeof node === "object" ? node.raw : node;
  return typeof raw === "number" && isFinite(raw) ? raw : null;
}
function epochToISO(node) {
  const raw = node && typeof node === "object" ? node.raw : node;
  if (raw == null || !isFinite(raw)) return null;
  return new Date(raw * 1000).toISOString().slice(0, 10);
}
function inferFrequency(sd) {
  const rate = num(sd && sd.dividendRate);
  const lastDiv = num(sd && sd.trailingAnnualDividendRate);
  if (rate && lastDiv && lastDiv > 0) {
    const ratio = rate / lastDiv;
    if (ratio > 0.2 && ratio < 5) return 4;
  }
  return rate ? 4 : 0;
}

function normalize(symbol, result) {
  const profile = result.assetProfile || {};
  const sd = result.summaryDetail || {};
  const cal = result.calendarEvents || {};
  const fin = result.financialData || {};
  const dks = result.defaultKeyStatistics || {};
  const trend = (result.recommendationTrend && result.recommendationTrend.trend) || [];
  const t0 = trend[0] || {};
  const hasAnalyst = [t0.strongBuy, t0.buy, t0.hold, t0.sell, t0.strongSell].some((v) => Number(v) > 0);

  return {
    symbol: symbol,
    sector: profile.sector || null,
    industry: profile.industry || null,
    dividendYield: num(sd.dividendYield),
    dividendRate: num(sd.dividendRate),
    exDividendDate: epochToISO(sd.exDividendDate) || epochToISO(cal && cal.exDividendDate),
    dividendDate: epochToISO(cal && cal.dividendDate) || epochToISO(sd.dividendDate),
    frequency: inferFrequency(sd),
    recommendationKey: fin.recommendationKey || null,
    recommendationMean: num(fin.recommendationMean),
    numberOfAnalysts: num(fin.numberOfAnalystOpinions),
    // Valuation & profitability for the Stock Health Grade (US coverage mostly).
    trailingPE: num(sd.trailingPE),
    forwardPE: num(sd.forwardPE) != null ? num(sd.forwardPE) : num(dks.forwardPE),
    returnOnEquity: num(fin.returnOnEquity), // fraction, e.g. 0.31 = 31%
    payoutRatio: num(sd.payoutRatio), // fraction, used by Dividend Safety
    analyst: hasAnalyst
      ? {
          strongBuy: Number(t0.strongBuy) || 0,
          buy: Number(t0.buy) || 0,
          hold: Number(t0.hold) || 0,
          sell: Number(t0.sell) || 0,
          strongSell: Number(t0.strongSell) || 0,
        }
      : null,
  };
}

async function fetchOne(symbol) {
  const s = await ensureSession(false);
  const url =
    "https://query2.finance.yahoo.com/v10/finance/quoteSummary/" +
    encodeURIComponent(symbol) +
    "?modules=" + MODULES + "&crumb=" + encodeURIComponent(s.crumb);
  let res = await httpGetRaw(url, s.cookie);
  if (res.status === 401 || res.status === 403) {
    const s2 = await ensureSession(true);
    res = await httpGetRaw(
      "https://query2.finance.yahoo.com/v10/finance/quoteSummary/" +
        encodeURIComponent(symbol) + "?modules=" + MODULES + "&crumb=" + encodeURIComponent(s2.crumb),
      s2.cookie
    );
  }
  if (res.status < 200 || res.status >= 300) throw new Error("status_" + res.status);
  const json = JSON.parse(res.body);
  const result = json && json.quoteSummary && json.quoteSummary.result && json.quoteSummary.result[0];
  if (!result) throw new Error("no_result");
  return normalize(symbol, result);
}

exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Cache-Control": "public, max-age=21600",
  };
  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers: headers, body: "" };

  try {
    const raw = ((event.queryStringParameters && event.queryStringParameters.symbols) || "").trim();
    if (!raw) return { statusCode: 200, headers: headers, body: JSON.stringify({ fundamentals: {}, errors: {} }) };
    const symbols = Array.from(new Set(raw.split(",").map((s) => s.trim()).filter(Boolean)));

    const settled = await Promise.allSettled(symbols.map((s) => fetchOne(s)));
    const fundamentals = {};
    const errors = {};
    settled.forEach((r, i) => {
      if (r.status === "fulfilled") fundamentals[symbols[i]] = r.value;
      else errors[symbols[i]] = String((r.reason && r.reason.message) || r.reason || "error");
    });

    return { statusCode: 200, headers: headers, body: JSON.stringify({ fundamentals: fundamentals, errors: errors }) };
  } catch (error) {
    return { statusCode: 200, headers: headers, body: JSON.stringify({ fundamentals: {}, errors: { _global: String((error && error.message) || error) } }) };
  }
};
