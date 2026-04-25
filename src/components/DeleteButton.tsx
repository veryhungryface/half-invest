'use client';

import { useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { deleteSymbol } from '@/lib/api';

export function DeleteButton({ symbol, className }: { symbol: string; className?: string }) {
  const qc = useQueryClient();
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation();
        await deleteSymbol(symbol);
        qc.invalidateQueries({ queryKey: ['watchlist'] });
        qc.invalidateQueries({ queryKey: ['alerts'] });
      }}
      title="삭제"
      className={clsx(
        'w-4 h-4 text-ink-muted hover:text-sig-down transition-colors flex-shrink-0 text-2xs',
        className,
      )}
    >
      ✕
    </button>
  );
}
