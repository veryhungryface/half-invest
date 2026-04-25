'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import clsx from 'clsx';
import { getWatchlist } from '@/lib/api';
import { ASSET_CLASS_LABEL, type AssetClass, type WatchlistRow } from '@/lib/types';
import { fmtPct, fmtPrice, fmtRatio } from '@/lib/format';
import { useUIStore } from '@/lib/store';
import { Sparkline } from './Sparkline';
import { AddSymbolModal } from './AddSymbolModal';
import { DeleteButton } from './DeleteButton';

const GROUP_ORDER: AssetClass[] = ['us_stock', 'kr_stock', 'crypto', 'commodity', 'etf', 'fx'];

export function Watchlist() {
  const { data, isLoading } = useQuery({
    queryKey: ['watchlist'],
    queryFn: getWatchlist,
    refetchInterval: 30_000,
  });
  const selected = useUIStore((s) => s.selectedSymbol);
  const setSelected = useUIStore((s) => s.setSelectedSymbol);
  const [adding, setAdding] = useState(false);

  const items = data?.items ?? [];
  const groups = new Map<AssetClass, WatchlistRow[]>();
  for (const it of items) {
    const arr = groups.get(it.assetClass) ?? [];
    arr.push(it);
    groups.set(it.assetClass, arr);
  }

  return (
    <div className="h-full flex flex-col">
      <div className="h-8 px-3 flex items-center justify-between border-b hairline border-b-line">
        <span className="text-2xs tracking-wider text-ink-secondary uppercase">WATCHLIST</span>
        <span className="text-2xs text-ink-muted tnum">{items.length}</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="px-3 py-4 text-2xs text-ink-muted">불러오는 중…</div>
        )}
        {GROUP_ORDER.filter((g) => groups.has(g)).map((g) => (
          <div key={g}>
            <div className="h-6 px-3 flex items-center bg-bg-elev border-y hairline border-y-line">
              <span className="text-2xs tracking-wider text-ink-secondary">
                {ASSET_CLASS_LABEL[g]}
              </span>
            </div>
            {(groups.get(g) ?? []).map((it) => (
              <Row
                key={it.symbol}
                row={it}
                selected={it.symbol === selected}
                onClick={() => setSelected(it.symbol)}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="h-9 border-t hairline border-t-line flex">
        <button
          onClick={() => setAdding(true)}
          className="flex-1 text-2xs text-ink-secondary hover:text-ink-primary hover:bg-bg-hover transition-colors"
        >
          + 종목 추가
        </button>
      </div>
      {adding && <AddSymbolModal onClose={() => setAdding(false)} />}
    </div>
  );
}

function Row({
  row,
  selected,
  onClick,
}: {
  row: WatchlistRow;
  selected: boolean;
  onClick: () => void;
}) {
  const dd = row.ratio != null ? (row.ratio - 1) * 100 : null;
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
  const dot =
    row.level === 'half'
      ? 'bg-sig-half'
      : row.level === 'sixty'
        ? 'bg-sig-warn'
        : '';

  return (
    <div
      onClick={onClick}
      className={clsx(
        'group h-[44px] px-3 flex items-center gap-2 cursor-pointer border-l-2 transition-colors',
        selected
          ? 'bg-bg-hover border-l-sig-accent'
          : 'border-l-transparent hover:bg-bg-hover',
      )}
    >
      <div className="w-1.5 h-1.5 flex-shrink-0">
        {dot && <div className={clsx('w-1.5 h-1.5 rounded-full', dot)} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-mono text-2xs text-ink-primary truncate">{row.symbol}</span>
          <span className="font-mono text-2xs tnum text-ink-primary">
            {fmtPrice(row.lastPrice, row.currency)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-2xs text-ink-muted truncate font-kr">{row.displayName}</span>
          <div className="flex items-center gap-2">
            <Sparkline symbol={row.symbol} />
            <span className={clsx('font-mono text-2xs tnum w-12 text-right', ddColor)}>
              {fmtRatio(row.ratio)}
            </span>
          </div>
        </div>
      </div>
      <DeleteButton symbol={row.symbol} className="opacity-0 group-hover:opacity-100" />
    </div>
  );
}
