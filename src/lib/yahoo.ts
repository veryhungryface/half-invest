import { LRUCache } from 'lru-cache';
import pLimit from 'p-limit';
import type { Candle, Quote, Range } from './types';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const limit = pLimit(4);

const quoteCache = new LRUCache<string, Quote>({ max: 500, ttl: 30 * 1000 });
const historyCache = new LRUCache<string, { candles: Candle[]; ath: number; athDate: number; currency: string }>({
  max: 200,
  ttl: 60 * 60 * 1000,
});
const maxHistoryCache = new LRUCache<string, { candles: Candle[]; ath: number; athDate: number; currency: string }>({
  max: 200,
  ttl: 24 * 60 * 60 * 1000,
});

const RANGE_PARAM: Record<Range, { range: string; interval: string }> = {
  '1M': { range: '1mo', interval: '1d' },
  '3M': { range: '3mo', interval: '1d' },
  '6M': { range: '6mo', interval: '1d' },
  '1Y': { range: '1y', interval: '1d' },
  '5Y': { range: '5y', interval: '1wk' },
  MAX: { range: 'max', interval: '1mo' },
};

interface YahooChartResp {
  chart?: {
    result?: Array<{
      meta?: {
        currency?: string;
        symbol?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        exchangeName?: string;
        instrumentType?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
          volume?: (number | null)[];
        }>;
      };
    }>;
    error?: { code: string; description: string } | null;
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return (await res.json()) as T;
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      const delay = 300 * Math.pow(2, i);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

async function fetchChart(symbol: string, range: string, interval: string): Promise<{
  candles: Candle[];
  meta: NonNullable<NonNullable<YahooChartResp['chart']>['result']>[number]['meta'];
}> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol,
  )}?range=${range}&interval=${interval}&includePrePost=false&events=div%2Csplit`;
  const json = await fetchJson<YahooChartResp>(url);
  const result = json.chart?.result?.[0];
  if (!result || !result.timestamp || !result.indicators?.quote?.[0]) {
    throw new Error(`No data for ${symbol}`);
  }
  const ts = result.timestamp;
  const q = result.indicators.quote[0];
  const candles: Candle[] = [];
  for (let i = 0; i < ts.length; i++) {
    const close = q.close?.[i];
    const open = q.open?.[i];
    if (close == null || open == null) continue;
    candles.push({
      time: ts[i],
      open,
      high: q.high?.[i] ?? close,
      low: q.low?.[i] ?? close,
      close,
      volume: q.volume?.[i] ?? undefined,
    });
  }
  return { candles, meta: result.meta };
}

export async function fetchQuote(symbol: string): Promise<Quote> {
  const cached = quoteCache.get(symbol);
  if (cached) return cached;

  return limit(async () => {
    const cached2 = quoteCache.get(symbol);
    if (cached2) return cached2;

    const { meta } = await withRetry(() => fetchChart(symbol, '5d', '1d'));
    const price = meta?.regularMarketPrice;
    if (typeof price !== 'number') throw new Error(`No price for ${symbol}`);
    const prevClose = meta?.chartPreviousClose ?? meta?.previousClose ?? price;
    const changePct = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;
    const out: Quote = {
      symbol,
      price,
      currency: meta?.currency ?? 'USD',
      changePct,
      prevClose,
      ts: Date.now(),
    };
    quoteCache.set(symbol, out);
    return out;
  });
}

function pickHistoryCache(range: Range) {
  return range === 'MAX' ? maxHistoryCache : historyCache;
}

export async function fetchHistory(
  symbol: string,
  range: Range,
): Promise<{ candles: Candle[]; ath: number; athDate: number; currency: string }> {
  const cache = pickHistoryCache(range);
  const key = `${symbol}:${range}`;
  const cached = cache.get(key);
  if (cached) return cached;

  return limit(async () => {
    const cached2 = cache.get(key);
    if (cached2) return cached2;

    const params = RANGE_PARAM[range];
    const { candles, meta } = await withRetry(() =>
      fetchChart(symbol, params.range, params.interval),
    );

    let ath = 0;
    let athDate = 0;
    for (const c of candles) {
      if (c.high > ath) {
        ath = c.high;
        athDate = c.time * 1000;
      }
    }
    const out = {
      candles,
      ath,
      athDate,
      currency: meta?.currency ?? 'USD',
    };
    cache.set(key, out);
    return out;
  });
}

export async function validateSymbol(symbol: string): Promise<{
  ok: boolean;
  displayName?: string;
  currency?: string;
  exchange?: string;
}> {
  try {
    const { meta } = await fetchChart(symbol, '5d', '1d');
    if (typeof meta?.regularMarketPrice !== 'number') return { ok: false };
    return {
      ok: true,
      displayName: meta?.symbol ?? symbol,
      currency: meta?.currency ?? 'USD',
      exchange: meta?.exchangeName,
    };
  } catch {
    return { ok: false };
  }
}
