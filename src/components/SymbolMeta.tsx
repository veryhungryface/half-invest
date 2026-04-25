'use client';

import { useQuery } from '@tanstack/react-query';
import { getHistory, getWatchlist } from '@/lib/api';
import { useUIStore } from '@/lib/store';
import { ASSET_CLASS_LABEL } from '@/lib/types';
import { daysSince, fmtDate, fmtPrice } from '@/lib/format';

export function SymbolMeta() {
  const symbol = useUIStore((s) => s.selectedSymbol);
  const { data: wl } = useQuery({ queryKey: ['watchlist'], queryFn: getWatchlist });
  const { data: hist } = useQuery({
    queryKey: ['history', symbol, '1Y'],
    queryFn: () => getHistory(symbol, '1Y'),
  });
  const { data: histMax } = useQuery({
    queryKey: ['history', symbol, 'MAX'],
    queryFn: () => getHistory(symbol, 'MAX'),
    staleTime: 60 * 60 * 1000,
  });
  const meta = wl?.items.find((i) => i.symbol === symbol);
  if (!meta) return null;

  const ath = histMax?.ath ?? hist?.ath ?? meta.ath ?? null;
  const athDate = histMax?.athDate ?? hist?.athDate ?? meta.athDate ?? null;
  const days = daysSince(athDate);

  // 52-week range
  const candles1y = hist?.candles ?? [];
  let lo = Infinity;
  let hi = -Infinity;
  for (const c of candles1y) {
    if (c.low < lo) lo = c.low;
    if (c.high > hi) hi = c.high;
  }
  const last = candles1y[candles1y.length - 1]?.close ?? null;
  const pos = last != null && hi > lo ? (last - lo) / (hi - lo) : null;

  return (
    <div className="p-3 space-y-3">
      <div className="text-2xs tracking-wider text-ink-secondary uppercase">METADATA</div>
      <Pair k="자산군" v={ASSET_CLASS_LABEL[meta.assetClass]} />
      <Pair k="통화" v={meta.currency} />
      <Pair k="ATH" v={fmtPrice(ath, meta.currency)} mono />
      <Pair k="ATH 일자" v={fmtDate(athDate)} mono />
      <Pair k="ATH 경과" v={days != null ? `${days}일` : '—'} mono />
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-2xs text-ink-muted tracking-wider uppercase">52W RANGE</span>
          <span className="text-2xs font-mono tnum text-ink-secondary">
            {fmtPrice(lo === Infinity ? null : lo, meta.currency)} – {fmtPrice(hi === -Infinity ? null : hi, meta.currency)}
          </span>
        </div>
        <div className="relative h-1 bg-bg-elev border hairline border-line">
          {pos != null && (
            <div
              className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3 bg-sig-accent"
              style={{ left: `${Math.max(0, Math.min(1, pos)) * 100}%` }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Pair({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between text-2xs">
      <span className="text-ink-muted tracking-wider uppercase">{k}</span>
      <span className={mono ? 'font-mono tnum text-ink-primary' : 'text-ink-primary'}>{v}</span>
    </div>
  );
}
