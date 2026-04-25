'use client';

import type { AlertLevel, AssetClass, Range, WatchlistRow } from './types';

export interface QuoteResponse {
  symbol: string;
  price: number;
  currency: string;
  changePct: number;
  prevClose: number;
  ts: number;
  alert: { level: AlertLevel; ratio: number };
}

export async function getWatchlist(): Promise<{ items: WatchlistRow[] }> {
  const r = await fetch('/api/watchlist', { cache: 'no-store' });
  if (!r.ok) throw new Error('watchlist failed');
  return r.json();
}

export async function getQuote(symbol: string): Promise<QuoteResponse> {
  const r = await fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('quote failed');
  return r.json();
}

export interface HistoryResp {
  symbol: string;
  range: Range;
  candles: { time: number; open: number; high: number; low: number; close: number }[];
  ath: number;
  athDate: number;
}

export async function getHistory(symbol: string, range: Range): Promise<HistoryResp> {
  const r = await fetch(`/api/history?symbol=${encodeURIComponent(symbol)}&range=${range}`, {
    cache: 'no-store',
  });
  if (!r.ok) throw new Error('history failed');
  return r.json();
}

export interface AlertItem {
  symbol: string;
  level: AlertLevel;
  ratio: number;
  triggeredAt: number | null;
  acknowledged: boolean;
  displayName: string;
  assetClass?: AssetClass;
  currency?: string;
  lastPrice?: number | null;
  ath?: number | null;
}

export async function getAlerts(): Promise<{ alerts: AlertItem[] }> {
  const r = await fetch('/api/alerts', { cache: 'no-store' });
  if (!r.ok) throw new Error('alerts failed');
  return r.json();
}

export async function ackAlert(symbol: string): Promise<void> {
  await fetch('/api/alerts/ack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });
}

export async function refreshAll(): Promise<void> {
  await fetch('/api/refresh', { method: 'POST' });
}

export async function addSymbol(input: {
  symbol: string;
  displayName?: string;
  assetClass: AssetClass;
  currency?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const r = await fetch('/api/watchlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    return { ok: false, error: j.error ?? 'add_failed' };
  }
  return { ok: true };
}

export async function deleteSymbol(symbol: string): Promise<void> {
  await fetch(`/api/watchlist?symbol=${encodeURIComponent(symbol)}`, { method: 'DELETE' });
}
