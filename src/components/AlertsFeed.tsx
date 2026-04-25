'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { ackAlert, getAlerts, type AlertItem } from '@/lib/api';
import { fmtDrawdown, fmtPrice, fmtRatio } from '@/lib/format';
import { useUIStore } from '@/lib/store';

export function AlertsFeed() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: getAlerts,
    refetchInterval: 60_000,
  });
  const setSelected = useUIStore((s) => s.setSelectedSymbol);

  // Browser notification on new alerts.
  const seenRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }, []);
  useEffect(() => {
    if (!data) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') {
      data.alerts.forEach((a) => seenRef.current.add(`${a.symbol}:${a.level}`));
      return;
    }
    for (const a of data.alerts) {
      const key = `${a.symbol}:${a.level}`;
      if (!seenRef.current.has(key)) {
        seenRef.current.add(key);
        const dd = fmtDrawdown(a.ratio);
        new Notification(
          a.level === 'half' ? `${a.displayName} · 사상최고가의 절반` : `${a.displayName} · -40% 도달`,
          { body: `${a.symbol} ${dd} (현재가 ${fmtPrice(a.lastPrice, a.currency ?? 'USD')})` },
        );
      }
    }
  }, [data]);

  const alerts = data?.alerts ?? [];
  const active = alerts.filter((a) => !a.acknowledged);
  const acked = alerts.filter((a) => a.acknowledged);

  return (
    <div>
      <div className="h-8 px-3 flex items-center justify-between border-b hairline border-b-line">
        <span className="text-2xs tracking-wider text-ink-secondary uppercase">ALERTS</span>
        <span className="text-2xs text-ink-muted tnum">{active.length}</span>
      </div>
      {isLoading && <div className="px-3 py-3 text-2xs text-ink-muted">불러오는 중…</div>}
      {!isLoading && alerts.length === 0 && (
        <div className="px-3 py-6 text-2xs text-ink-muted">
          현재 -40% 이하로 떨어진 종목이 없습니다.
        </div>
      )}
      {active.map((a) => (
        <Row
          key={a.symbol}
          a={a}
          onSelect={() => setSelected(a.symbol)}
          onAck={async () => {
            await ackAlert(a.symbol);
            qc.invalidateQueries({ queryKey: ['alerts'] });
          }}
        />
      ))}
      {acked.length > 0 && (
        <div className="px-3 py-2 text-2xs text-ink-muted tracking-wider uppercase border-t hairline border-t-line">
          확인됨
        </div>
      )}
      {acked.map((a) => (
        <Row key={a.symbol} a={a} acked onSelect={() => setSelected(a.symbol)} />
      ))}
    </div>
  );
}

function Row({
  a,
  onSelect,
  onAck,
  acked,
}: {
  a: AlertItem;
  onSelect: () => void;
  onAck?: () => void;
  acked?: boolean;
}) {
  const levelLabel = a.level === 'half' ? '−50%' : '−40%';
  const levelClass = a.level === 'half' ? 'text-sig-half border-sig-half' : 'text-sig-warn border-sig-warn';
  return (
    <div
      onClick={onSelect}
      className={clsx(
        'px-3 py-2 border-b hairline border-b-line cursor-pointer hover:bg-bg-hover',
        acked && 'opacity-50',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-2xs text-ink-primary truncate">{a.symbol}</span>
        <span className={clsx('font-mono text-2xs px-1.5 border hairline', levelClass)}>{levelLabel}</span>
      </div>
      <div className="flex items-center justify-between mt-0.5">
        <span className="text-2xs text-ink-muted truncate font-kr">{a.displayName}</span>
        <span className="font-mono tnum text-2xs text-ink-primary">{fmtRatio(a.ratio)}</span>
      </div>
      <div className="flex items-center justify-between mt-1">
        <span className="text-2xs text-ink-muted">
          현재 {fmtPrice(a.lastPrice, a.currency ?? 'USD')} / ATH {fmtPrice(a.ath, a.currency ?? 'USD')}
        </span>
        {!acked && onAck && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAck();
            }}
            className="text-2xs text-ink-secondary hover:text-ink-primary"
          >
            확인
          </button>
        )}
      </div>
    </div>
  );
}
