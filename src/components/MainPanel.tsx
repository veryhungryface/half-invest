'use client';

import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { getHistory, getQuote, getWatchlist } from '@/lib/api';
import { useUIStore } from '@/lib/store';
import { fmtDate, fmtDrawdown, fmtPct, fmtPrice, fmtRatio } from '@/lib/format';
import type { Range } from '@/lib/types';
import { PriceChart } from './PriceChart';

const RANGES: Range[] = ['1M', '3M', '6M', '1Y', '5Y', 'MAX'];

export function MainPanel() {
  const symbol = useUIStore((s) => s.selectedSymbol);
  const range = useUIStore((s) => s.range);
  const setRange = useUIStore((s) => s.setRange);

  const { data: wl } = useQuery({
    queryKey: ['watchlist'],
    queryFn: getWatchlist,
    refetchInterval: 30_000,
  });
  const meta = wl?.items.find((i) => i.symbol === symbol);
  const currency = meta?.currency ?? 'USD';

  const { data: quote } = useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => getQuote(symbol),
    refetchInterval: 30_000,
  });

  const { data: history, isFetching } = useQuery({
    queryKey: ['history', symbol, range],
    queryFn: () => getHistory(symbol, range),
    placeholderData: (prev) => prev,
  });

  const ratio = history?.ath ? (quote?.price ?? 0) / history.ath : null;
  const dd = ratio != null ? (ratio - 1) * 100 : null;
  const ddColor =
    dd == null
      ? 'text-ink-muted'
      : dd <= -50
        ? 'text-sig-half'
        : dd <= -40
          ? 'text-sig-warn'
          : dd < 0
            ? 'text-sig-down'
            : 'text-sig-up';

  return (
    <div className="h-full flex flex-col">
      <div className="border-b hairline border-b-line">
        <div className="px-5 pt-4 pb-3 flex items-end justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-base text-ink-primary tracking-wide">{symbol}</span>
              <span className="text-ink-secondary text-2xs truncate">{meta?.displayName}</span>
            </div>
            <div className="flex items-baseline gap-4 mt-2">
              <span className="font-mono tnum text-3xl text-ink-primary leading-none">
                {fmtPrice(quote?.price ?? meta?.lastPrice ?? null, currency)}
              </span>
              <span
                className={clsx(
                  'font-mono tnum text-sm',
                  (quote?.changePct ?? 0) >= 0 ? 'text-sig-up' : 'text-sig-down',
                )}
              >
                {fmtPct(quote?.changePct)}
              </span>
              <span className="text-2xs text-ink-muted tracking-wider uppercase">{currency}</span>
            </div>
          </div>
          <div className="flex items-stretch gap-0 text-2xs">
            <Stat label="ATH" value={fmtPrice(history?.ath, currency)} />
            <Stat label="ATH 일자" value={fmtDate(history?.athDate)} />
            <Stat label="ATH 대비" value={fmtRatio(ratio)} valueClass={ddColor} />
            <Stat label="낙폭" value={fmtDrawdown(ratio)} valueClass={ddColor} />
          </div>
        </div>
        <div className="px-5 h-9 flex items-center gap-1 border-t hairline border-t-line">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={clsx(
                'h-6 px-3 text-2xs font-mono tracking-wider transition-colors',
                r === range
                  ? 'bg-bg-elev text-ink-primary border hairline border-line-strong'
                  : 'text-ink-secondary hover:text-ink-primary',
              )}
            >
              {r}
            </button>
          ))}
          {isFetching && (
            <span className="ml-3 text-2xs text-ink-muted">로딩…</span>
          )}
        </div>
      </div>
      <div className="flex-1 relative">
        <PriceChart data={history} currency={currency} />
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="px-4 border-l hairline border-l-line min-w-[7rem]">
      <div className="text-2xs text-ink-muted tracking-wider uppercase">{label}</div>
      <div className={clsx('font-mono tnum text-ink-primary mt-1', valueClass)}>{value}</div>
    </div>
  );
}
