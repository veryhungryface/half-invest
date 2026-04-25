import { NextResponse } from 'next/server';
import pLimit from 'p-limit';
import { getWatchlist, setLastPrice, setAth, getAth } from '@/lib/db';
import { fetchHistory, fetchQuote } from '@/lib/yahoo';
import { recomputeForSymbol } from '@/lib/alerts';

export const dynamic = 'force-dynamic';

export async function POST() {
  const items = getWatchlist();
  const limit = pLimit(4);
  const results = await Promise.allSettled(
    items.map((it) =>
      limit(async () => {
        const existingAth = getAth(it.symbol);
        if (!existingAth) {
          // Seed ATH if missing.
          const h = await fetchHistory(it.symbol, 'MAX');
          if (h.ath > 0 && h.athDate > 0) setAth(it.symbol, h.ath, h.athDate, 'MAX');
        }
        const q = await fetchQuote(it.symbol);
        setLastPrice(it.symbol, q.price, q.ts);
        recomputeForSymbol(it.symbol, q.price);
        return { symbol: it.symbol, ok: true };
      }),
    ),
  );
  const ok = results.filter((r) => r.status === 'fulfilled').length;
  return NextResponse.json({ ok, total: items.length });
}
