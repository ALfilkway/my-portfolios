// netlify/functions/quote.js  (CommonJS — see netlify/functions/package.json {"type":"commonjs"})
// Cookie/crumb-free Yahoo proxy built on the stable /v8/finance/chart endpoint.
// Works for stocks, indices (^...), AND FX pairs (USDKWD=X) through one code path.
//
// Output shape matches the frontend service, which parses `json.quoteResponse.result`
// (array, keyed by .symbol). Each result is normalized to the field names the
// dashboard math reads: price, previousClose, change, changePercent, currency, name,
// dividendRate, dividendYield. Sub-unit currencies (Kuwaiti fils KWF, UK pence
// GBp/GBX) are converted to the major unit. No internal imports beyond Node 'https'.

const https = require("https");

// User-Agent is overridable via env (no hardcoded secrets; Yahoo needs no API key).
const UA =
  process.env.YF_USER_AGENT ||
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const HOSTS = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"];
const REQ_TIMEOUT_MS = 8000;
const MAX_CONCURRENCY = 4;

const SUBUNIT = {
  KWF: { factor: 1000, major: "KWD" },
  GBp: { factor: 100, major: "GBP" },
  GBX: { factor: 100, major: "GBP" },
  ZAc: { factor: 100, major: "ZAR" },
  ILA: { factor: 100, major: "ILS" },
};

// Normalize to a finite Number (Yahoo occasionally returns numeric strings),
// so the UI never receives "123.45" and produces NaN in calculations.
function num(v) {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

// Promise-based HTTPS GET with browser-like headers + timeout (no extra deps).
function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": UA,
          Accept: "application/json,text/plain,*/*",
          "Accept-Language": "en-US,en;q=0.9",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (status < 200 || status >= 300) return reject(new Error("status_" + status));
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error("bad_json"));
          }
        });
      }
    );
    req.on("error", (e) => reject(e));
    req.setTimeout(REQ_TIMEOUT_MS, () => req.destroy(new Error("timeout")));
  });
}

function lastTwoCloses(result) {
  const q = result && result.indicators && result.indicators.quote && result.indicators.quote[0];
  const closes = q && q.close;
  if (!Array.isArray(closes)) return [null, null];
  const valid = closes.filter((c) => typeof c === "number" && isFinite(c));
  if (valid.length === 0) return [null, null];
  if (valid.length === 1) return [null, valid[0]];
  return [valid[valid.length - 2], valid[valid.length - 1]];
}

function trailingAnnualDividend(result) {
  const divs = result && result.events ? result.events.dividends : null;
  if (!divs || typeof divs !== "object") return null;
  const cutoff = Date.now() / 1000 - 365 * 24 * 60 * 60;
  let sum = 0;
  let found = false;
  for (const k of Object.keys(divs)) {
    const d = divs[k];
    const when = num(d && d.date) != null ? num(d.date) : Number(k);
    const amt = num(d && d.amount);
    if (amt != null && when != null && when >= cutoff) {
      sum += amt;
      found = true;
    }
  }
  return found ? sum : null;
}

// Build the normalized quote object the dashboard expects, keyed by `symbol`.
function normalize(symbol, result) {
  const meta = result && result.meta;
  if (!meta) throw new Error("no_meta");

  const pair = lastTwoCloses(result);
  let price = num(meta.regularMarketPrice);
  if (price == null) price = pair[1];
  let previousClose =
    pair[0] != null ? pair[0] : num(meta.previousClose) != null ? num(meta.previousClose) : num(meta.chartPreviousClose);
  let dividendRate = trailingAnnualDividend(result);

  let currency = meta.currency || null;
  const sub = currency && SUBUNIT[currency];
  if (sub) {
    if (price != null) price = price / sub.factor;
    if (previousClose != null) previousClose = previousClose / sub.factor;
    if (dividendRate != null) dividendRate = dividendRate / sub.factor;
    currency = sub.major;
  }

  const dividendYield = dividendRate != null && price ? dividendRate / price : null;
  const change = price != null && previousClose != null ? price - previousClose : null;
  const changePercent =
    price != null && previousClose ? ((price - previousClose) / previousClose) * 100 : null;

  // 7-day sparkline: last ~7 valid daily closes (sub-unit normalized to match price).
  const seriesCloses =
    (result.indicators && result.indicators.quote && result.indicators.quote[0] && result.indicators.quote[0].close) || [];
  let spark = seriesCloses.filter((c) => typeof c === "number" && isFinite(c)).slice(-7);
  if (sub && spark.length) spark = spark.map((c) => c / sub.factor);

  // Pre/after-hours extended price when Yahoo exposes it on the chart meta
  // (usually only outside regular session; null otherwise — graceful blank).
  let extendedPrice = num(meta.preMarketPrice) != null ? num(meta.preMarketPrice) : num(meta.postMarketPrice);
  const extendedLabel = num(meta.preMarketPrice) != null ? "pre" : num(meta.postMarketPrice) != null ? "post" : null;
  if (sub && extendedPrice != null) extendedPrice = extendedPrice / sub.factor;

  return {
    symbol: symbol, // exact requested symbol (incl. =X / ^) so the client maps it
    name: meta.longName || meta.shortName || symbol,
    price: price,
    previousClose: previousClose,
    change: change,
    changePercent: changePercent,
    currency: currency,
    dividendRate: dividendRate,
    dividendYield: dividendYield,
    spark: spark.length ? spark : null,
    extendedPrice: extendedPrice,
    extendedLabel: extendedLabel,
    marketState: meta.marketState || null,
    quoteType: meta.instrumentType || null,
    source: "v8",
  };
}

async function fetchSymbol(symbol) {
  const pathPart =
    "/v8/finance/chart/" + encodeURIComponent(symbol) + "?interval=1d&range=1y&events=div";
  let lastErr = "unknown";
  for (const host of HOSTS) {
    try {
      const json = await httpGetJson("https://" + host + pathPart);
      const chart = json && json.chart;
      if (chart && chart.error) {
        lastErr = (chart.error && chart.error.code) || "chart_error";
        continue;
      }
      const result = chart && chart.result && chart.result[0];
      if (!result) {
        lastErr = "no_result";
        continue;
      }
      return normalize(symbol, result);
    } catch (e) {
      lastErr = String((e && e.message) || e);
    }
  }
  throw new Error(lastErr);
}

// Bounded concurrency so we never burst Yahoo with N parallel requests.
async function mapLimited(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      try {
        results[idx] = { ok: true, value: await fn(items[idx]) };
      } catch (e) {
        results[idx] = { ok: false, error: String((e && e.message) || e) };
      }
    }
  }
  const n = Math.min(limit, items.length) || 1;
  const workers = [];
  for (let w = 0; w < n; w++) workers.push(worker());
  await Promise.all(workers);
  return results;
}

exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Cache-Control": "public, max-age=30",
  };
  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers: headers, body: "" };

  try {
    const raw = ((event.queryStringParameters && event.queryStringParameters.symbols) || "").trim();
    if (!raw) {
      return { statusCode: 200, headers: headers, body: JSON.stringify({ quoteResponse: { result: [] }, errors: {} }) };
    }
    const symbols = Array.from(new Set(raw.split(",").map((s) => s.trim()).filter(Boolean)));

    const settled = await mapLimited(symbols, MAX_CONCURRENCY, fetchSymbol);
    const result = [];
    const errors = {};
    settled.forEach((r, idx) => {
      const sym = symbols[idx];
      if (r.ok && r.value.price != null) result.push(r.value);
      else errors[sym] = r.ok ? "no_price" : r.error;
    });

    return {
      statusCode: 200,
      headers: headers,
      body: JSON.stringify({ quoteResponse: { result: result }, errors: errors }),
    };
  } catch (error) {
    return {
      statusCode: 200,
      headers: headers,
      body: JSON.stringify({ quoteResponse: { result: [] }, errors: { _global: String((error && error.message) || error) } }),
    };
  }
};
