import { NextResponse } from 'next/server';
import { getActiveAlerts, getWatchlist } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const alerts = getActiveAlerts();
  const watchlist = getWatchlist();
  const meta = new Map(watchlist.map((w) => [w.symbol, w]));
  const enriched = alerts.map((a) => ({
    ...a,
    displayName: meta.get(a.symbol)?.displayName ?? a.symbol,
    assetClass: meta.get(a.symbol)?.assetClass,
    currency: meta.get(a.symbol)?.currency,
    lastPrice: meta.get(a.symbol)?.lastPrice,
    ath: meta.get(a.symbol)?.ath,
  }));
  return NextResponse.json({ alerts: enriched });
}
