export function fmtPrice(value: number | null | undefined, currency = 'USD'): string {
  if (value == null || !Number.isFinite(value)) return '—';
  if (currency === 'KRW') {
    return new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 }).format(value);
  }
  if (value >= 10000) return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
  if (value >= 100) return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(value);
}

export function fmtPct(value: number | null | undefined, signed = true): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const sign = signed && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function fmtRatio(ratio: number | null | undefined): string {
  if (ratio == null || !Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toFixed(1)}%`;
}

export function fmtDrawdown(ratio: number | null | undefined): string {
  if (ratio == null || !Number.isFinite(ratio)) return '—';
  const dd = (ratio - 1) * 100;
  return `${dd.toFixed(1)}%`;
}

export function daysSince(epochMs: number | null | undefined): number | null {
  if (!epochMs) return null;
  const days = Math.floor((Date.now() - epochMs) / (1000 * 60 * 60 * 24));
  return days;
}

export function fmtDate(epochMs: number | null | undefined): string {
  if (!epochMs) return '—';
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(epochMs));
}
