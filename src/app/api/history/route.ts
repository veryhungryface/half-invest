import { NextResponse } from 'next/server';
import { fetchHistory } from '@/lib/yahoo';
import { setAth } from '@/lib/db';
import type { Range } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_RANGES: Range[] = ['1M', '3M', '6M', '1Y', '5Y', 'MAX'];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get('symbol');
  const rangeRaw = (searchParams.get('range') ?? '1Y') as Range;
  if (!symbol) {
    return NextResponse.json({ error: 'symbol required' }, { status: 400 });
  }
  const range: Range = VALID_RANGES.includes(rangeRaw) ? rangeRaw : '1Y';

  try {
    const data = await fetchHistory(symbol, range);
    if (range === 'MAX' || range === '5Y') {
      if (data.ath > 0 && data.athDate > 0) {
        setAth(symbol, data.ath, data.athDate, range);
      }
    }
    return NextResponse.json({ symbol, range, ...data });
  } catch (e) {
    return NextResponse.json(
      { error: 'fetch_failed', detail: String(e) },
      { status: 502 },
    );
  }
}
