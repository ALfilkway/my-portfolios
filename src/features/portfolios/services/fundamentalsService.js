// fundamentalsService.js
// Relative endpoint — Vite proxies /.netlify/functions -> :8888, and netlify dev
// serves it on 8888 directly. No port/host hardcoding.
//
// The serverless function returns: { fundamentals: { SYM: {...} }, errors: {} }.
// This service maps that shape straight onto the holdings keyed by ticker. It also
// tolerates a raw Yahoo quoteSummary array as a defensive fallback (keyed by the
// item's own symbol — never positionally). 6-hour cache; chunked; abortable;
// one retry on transient 5xx/429 so a flaky crumb handshake doesn't blank grades.
const ENDPOINT = "/.netlify/functions/fundamentals";
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours
const cache = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ingest(jsonResult, into) {
  if (!jsonResult) return;
  // Primary (our function): { fundamentals: { SYM: {...} } }
  if (jsonResult.fundamentals && typeof jsonResult.fundamentals === "object") {
    Object.assign(into, jsonResult.fundamentals);
    return;
  }
  // Defensive fallback: raw Yahoo { quoteSummary: { result: [ {...} ] } }.
  const result = jsonResult.quoteSummary && jsonResult.quoteSummary.result;
  if (Array.isArray(result)) {
    for (const item of result) {
      const sym =
        (item && item.symbol) ||
        (item && item.price && item.price.symbol) ||
        (item && item.quoteType && item.quoteType.symbol);
      if (sym) into[sym] = item;
    }
  }
}

export async function fetchFundamentals(symbols, { force = false, signal } = {}) {
  const unique = [...new Set((symbols || []).map((s) => s.trim()).filter(Boolean))];
  if (unique.length === 0) return { fundamentals: {}, errors: {} };

  const now = Date.now();
  const fresh = {};
  const stale = [];
  for (const s of unique) {
    const hit = cache.get(s);
    if (!force && hit && now - hit.ts < CACHE_TTL) fresh[s] = hit.data;
    else stale.push(s);
  }
  if (stale.length === 0) return { fundamentals: fresh, errors: {} };

  const fundamentals = { ...fresh };
  const errors = {};

  for (let i = 0; i < stale.length; i += 10) {
    const part = stale.slice(i, i + 10);
    const url = `${ENDPOINT}?symbols=${encodeURIComponent(part.join(","))}`;
    let lastErr = "network_error";
    let ok = false;

    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
        if (!res.ok) {
          lastErr = `proxy_${res.status}`;
          if ((res.status >= 500 || res.status === 429) && attempt === 0) { await sleep(400); continue; }
          throw new Error(lastErr);
        }
        const jsonResult = await res.json();
        const parsed = {};
        ingest(jsonResult, parsed);
        const ts = Date.now();
        for (const [sym, f] of Object.entries(parsed)) {
          fundamentals[sym] = f;
          cache.set(sym, { data: f, ts });
        }
        if (jsonResult && jsonResult.errors) Object.assign(errors, jsonResult.errors);
        ok = true;
      } catch (e) {
        if (e.name === "AbortError") throw e;
        lastErr = e.message || "network_error";
        if (attempt === 0) { await sleep(400); continue; }
      }
    }
    if (!ok) for (const sym of part) errors[sym] = lastErr;
  }
  return { fundamentals, errors };
}
