import { NextResponse } from 'next/server';
import { fetchQuote } from '@/lib/yahoo';
import { setLastPrice } from '@/lib/db';
import { recomputeForSymbol } from '@/lib/alerts';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get('symbol');
  if (!symbol) {
    return NextResponse.json({ error: 'symbol required' }, { status: 400 });
  }
  try {
    const quote = await fetchQuote(symbol);
    setLastPrice(symbol, quote.price, quote.ts);
    const alert = recomputeForSymbol(symbol, quote.price);
    return NextResponse.json({ ...quote, alert });
  } catch (e) {
    return NextResponse.json(
      { error: 'fetch_failed', detail: String(e) },
      { status: 502 },
    );
  }
}
