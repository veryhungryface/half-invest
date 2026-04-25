import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  deleteWatchlistItem,
  getWatchlist,
  setAth,
  upsertWatchlistItem,
} from '@/lib/db';
import { fetchHistory, validateSymbol } from '@/lib/yahoo';
import type { AssetClass } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rows = getWatchlist();
  return NextResponse.json({ items: rows });
}

const PostBody = z.object({
  symbol: z.string().trim().min(1).max(20),
  displayName: z.string().trim().min(1).max(60).optional(),
  assetClass: z.enum(['us_stock', 'kr_stock', 'crypto', 'commodity', 'fx', 'etf']),
  currency: z.string().trim().min(1).max(8).optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const parsed = PostBody.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_body', issues: parsed.error.issues }, { status: 400 });
  }
  const { symbol, assetClass } = parsed.data;
  const validation = await validateSymbol(symbol);
  if (!validation.ok) {
    return NextResponse.json({ error: 'unknown_symbol' }, { status: 404 });
  }
  upsertWatchlistItem({
    symbol,
    displayName: parsed.data.displayName ?? validation.displayName ?? symbol,
    assetClass: assetClass as AssetClass,
    currency: parsed.data.currency ?? validation.currency ?? 'USD',
  });

  // Seed ATH async; don't block response.
  fetchHistory(symbol, 'MAX')
    .then((h) => {
      if (h.ath > 0 && h.athDate > 0) setAth(symbol, h.ath, h.athDate, 'MAX');
    })
    .catch(() => {});

  return NextResponse.json({ ok: true, symbol });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get('symbol');
  if (!symbol) return NextResponse.json({ error: 'symbol required' }, { status: 400 });
  deleteWatchlistItem(symbol);
  return NextResponse.json({ ok: true });
}
