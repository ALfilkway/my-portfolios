// quoteService.js
// Official relative endpoint — Vite proxies /.netlify/functions -> :8888,
// and netlify dev serves it on 8888 directly. No port/host hardcoding.
const ENDPOINT = "/.netlify/functions/quote";
const CACHE_TTL = 30 * 1000; // 30 ثانية
const cache = new Map(); // كاش محلي لحفظ الأسعار مؤقتاً

function readCache(symbols) {
  const fresh = {};
  const stale = [];
  const now = Date.now();
  for (const s of symbols) {
    const hit = cache.get(s);
    if (hit && now - hit.ts < CACHE_TTL) fresh[s] = hit.quote;
    else stale.push(s);
  }
  return { fresh, stale };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// جلب حزمة الأسعار مع معالجة مرنة للبيانات القادمة من ياهو
async function fetchChunk(part, signal) {
  const url = ENDPOINT + "?symbols=" + encodeURIComponent(part.join(","));
  let lastErr = "network_error";
  
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
      if (!res.ok) {
        lastErr = "proxy_" + res.status;
        if (res.status >= 500 || res.status === 429) {
          await sleep(400);
          continue; 
        }
        throw new Error(lastErr);
      }
      
      const jsonResult = await res.json();
      
      // تهيئة البيانات لتتوافق مع الفرونت إند
      const processedQuotes = {};
      const processedErrors = {};
      
      if (jsonResult && jsonResult.quoteResponse && jsonResult.quoteResponse.result) {
        jsonResult.quoteResponse.result.forEach(q => {
          if (q.symbol) {
            processedQuotes[q.symbol] = q;
          }
        });
      }
      
      return { quotes: processedQuotes, errors: processedErrors };
      
    } catch (e) {
      if (e.name === "AbortError") throw e;
      lastErr = e.message || "network_error";
      if (attempt === 0) {
        await sleep(400);
        continue;
      }
    }
  }
  throw new Error(lastErr);
}

// جلب الأسعار لرموز متعددة
export async function fetchQuotes(symbols, { force = false, signal } = {}) {
  const unique = [...new Set((symbols || []).map((s) => s.trim()).filter(Boolean))];
  if (unique.length === 0) return { quotes: {}, errors: {} };

  const { fresh, stale } = force ? { fresh: {}, stale: unique } : readCache(unique);
  if (stale.length === 0) return { quotes: fresh, errors: {} };

  const chunks = chunk(stale, 40);
  const quotes = { ...fresh };
  const errors = {};

  for (const part of chunks) {
    try {
      const data = await fetchChunk(part, signal);
      const now = Date.now();
      for (const [sym, q] of Object.entries(data.quotes || {})) {
        quotes[sym] = q;
        cache.set(sym, { quote: q, ts: now });
      }
      for (const [sym, err] of Object.entries(data.errors || {})) errors[sym] = err;
    } catch (e) {
      if (e.name === "AbortError") throw e;
      const reason = e.message || "network_error";
      for (const sym of part) errors[sym] = reason;
    }
  }
  return { quotes, errors };
}

// جلب سعر سهم مفرد (مثل كود التعبئة التلقائية عند البيع أو الشراء)
export async function fetchQuote(symbol, opts) {
  const { quotes, errors } = await fetchQuotes([symbol], opts);
  return { quote: quotes[symbol] || null, error: errors[symbol] || null };
}

export function quoteEndpoint() {
  return ENDPOINT;
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}