'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { addSymbol } from '@/lib/api';
import { ASSET_CLASS_LABEL, type AssetClass } from '@/lib/types';

export function AddSymbolModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [symbol, setSymbol] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [assetClass, setAssetClass] = useState<AssetClass>('us_stock');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const r = await addSymbol({
      symbol: symbol.trim().toUpperCase(),
      displayName: displayName.trim() || undefined,
      assetClass,
    });
    if (!r.ok) {
      setError(r.error === 'unknown_symbol' ? '심볼을 찾을 수 없습니다.' : '추가 실패');
      setSubmitting(false);
      return;
    }
    qc.invalidateQueries({ queryKey: ['watchlist'] });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-bg-panel border hairline border-line w-[28rem]"
      >
        <div className="h-9 px-4 flex items-center border-b hairline border-b-line">
          <span className="text-2xs tracking-wider text-ink-secondary uppercase">ADD SYMBOL</span>
        </div>
        <div className="p-4 space-y-3">
          <Field label="심볼">
            <input
              autoFocus
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="예: AAPL · 005930.KS · BTC-USD · GC=F"
              className="w-full h-8 px-2 bg-bg-base border hairline border-line font-mono text-ink-primary text-2xs focus:outline-none focus:border-sig-accent"
            />
          </Field>
          <Field label="이름 (선택)">
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="자동 채움"
              className="w-full h-8 px-2 bg-bg-base border hairline border-line text-ink-primary text-2xs focus:outline-none focus:border-sig-accent"
            />
          </Field>
          <Field label="자산군">
            <select
              value={assetClass}
              onChange={(e) => setAssetClass(e.target.value as AssetClass)}
              className="w-full h-8 px-2 bg-bg-base border hairline border-line text-ink-primary text-2xs focus:outline-none focus:border-sig-accent"
            >
              {(['us_stock', 'kr_stock', 'crypto', 'commodity', 'etf', 'fx'] as AssetClass[]).map((c) => (
                <option key={c} value={c}>
                  {ASSET_CLASS_LABEL[c]}
                </option>
              ))}
            </select>
          </Field>
          {error && <div className="text-2xs text-sig-down">{error}</div>}
        </div>
        <div className="h-10 px-4 flex items-center justify-end gap-2 border-t hairline border-t-line">
          <button
            onClick={onClose}
            className="h-7 px-3 text-2xs text-ink-secondary hover:text-ink-primary"
          >
            취소
          </button>
          <button
            onClick={submit}
            disabled={!symbol.trim() || submitting}
            className={clsx(
              'h-7 px-3 text-2xs border hairline transition-colors',
              !symbol.trim() || submitting
                ? 'text-ink-muted border-line cursor-not-allowed'
                : 'text-ink-primary border-sig-accent hover:bg-sig-accent/10',
            )}
          >
            {submitting ? '확인중…' : '추가'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-2xs text-ink-muted mb-1 tracking-wider uppercase">{label}</div>
      {children}
    </label>
  );
}
