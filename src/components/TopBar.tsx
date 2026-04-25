'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getAlerts, getWatchlist, refreshAll } from '@/lib/api';
import { fmtPct, fmtPrice } from '@/lib/format';
import clsx from 'clsx';

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function isMarketOpen(zone: 'US' | 'KR'): boolean {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: zone === 'US' ? 'America/New_York' : 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const wd = parts.find((p) => p.type === 'weekday')?.value ?? '';
  const hh = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const mm = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  if (wd === 'Sat' || wd === 'Sun') return false;
  const t = hh * 60 + mm;
  if (zone === 'US') return t >= 9 * 60 + 30 && t <= 16 * 60;
  return t >= 9 * 60 && t <= 15 * 60 + 30;
}

export function TopBar() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['watchlist'],
    queryFn: getWatchlist,
    refetchInterval: 30_000,
  });
  const { data: alertsData } = useQuery({
    queryKey: ['alerts'],
    queryFn: getAlerts,
    refetchInterval: 60_000,
  });
  const now = useClock();
  const usOpen = isMarketOpen('US');
  const krOpen = isMarketOpen('KR');
  const alertCount = alertsData?.alerts.filter((a) => !a.acknowledged).length ?? 0;
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await refreshAll();
      await qc.invalidateQueries();
    } finally {
      setRefreshing(false);
    }
  }

  const items = data?.items ?? [];
  const tape = [...items, ...items]; // duplicate for seamless loop

  return (
    <div className="h-11 flex items-stretch text-2xs tnum select-none">
      <div className="px-3 flex items-center border-r hairline border-r-line">
        <span className="font-mono font-semibold tracking-wider text-ink-primary">HALF·INVEST</span>
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 flex items-center">
          <div className="ticker-tape flex whitespace-nowrap">
            {tape.map((it, i) => {
              const dd = it.ratio != null ? (it.ratio - 1) * 100 : null;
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
                <span key={`${it.symbol}-${i}`} className="px-4 flex items-center gap-2 border-r hairline border-r-line h-11">
                  <span className="font-mono text-ink-secondary">{it.symbol}</span>
                  <span className="text-ink-primary">{fmtPrice(it.lastPrice, it.currency)}</span>
                  <span className={ddColor}>{fmtPct(dd, true)}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 px-3 border-l hairline border-l-line">
        <SessionDot label="NYSE" open={usOpen} />
        <SessionDot label="KRX" open={krOpen} />
        <span className="font-mono text-ink-secondary">
          {now.toLocaleTimeString('ko-KR', { hour12: false })} KST
        </span>
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className={clsx(
            'h-7 px-2 border hairline border-line text-ink-secondary hover:text-ink-primary hover:border-line-strong transition-colors',
            refreshing && 'opacity-50 cursor-not-allowed',
          )}
        >
          {refreshing ? '갱신중…' : '새로고침'}
        </button>
        <div className="relative h-7 px-2 border hairline border-line flex items-center gap-1.5">
          <span className="text-ink-secondary">알림</span>
          <span
            className={clsx(
              'font-mono text-ink-primary',
              alertCount > 0 && 'text-sig-warn',
            )}
          >
            {alertCount}
          </span>
        </div>
      </div>
    </div>
  );
}

function SessionDot({ label, open }: { label: string; open: boolean }) {
  return (
    <span className="flex items-center gap-1">
      <span
        className={clsx('w-1.5 h-1.5 rounded-full', open ? 'bg-sig-up' : 'bg-ink-muted')}
        style={{ boxShadow: open ? '0 0 6px #22c55e' : undefined }}
      />
      <span className="text-ink-muted">{label}</span>
    </span>
  );
}
