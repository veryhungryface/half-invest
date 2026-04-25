export type AssetClass =
  | 'us_stock'
  | 'kr_stock'
  | 'crypto'
  | 'commodity'
  | 'fx'
  | 'etf';

export type AlertLevel = 'none' | 'sixty' | 'half';

export type Range = '1M' | '3M' | '6M' | '1Y' | '5Y' | 'MAX';

export interface WatchlistItem {
  symbol: string;
  displayName: string;
  assetClass: AssetClass;
  currency: string;
  sortOrder: number;
  createdAt: number;
}

export interface AthSnapshot {
  symbol: string;
  ath: number;
  athDate: number;
  lastPrice: number;
  lastUpdated: number;
}

export interface AlertRow {
  symbol: string;
  level: AlertLevel;
  ratio: number;
  triggeredAt: number | null;
  acknowledged: boolean;
}

export interface Quote {
  symbol: string;
  price: number;
  currency: string;
  changePct: number;
  prevClose: number;
  ts: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface HistoryResponse {
  symbol: string;
  candles: Candle[];
  ath: number;
  athDate: number;
}

export interface WatchlistRow extends WatchlistItem {
  ath: number | null;
  athDate: number | null;
  lastPrice: number | null;
  changePct: number | null;
  ratio: number | null;
  level: AlertLevel;
  acknowledged: boolean;
}

export const ASSET_CLASS_LABEL: Record<AssetClass, string> = {
  us_stock: '미국주식',
  kr_stock: '한국주식',
  crypto: '암호화폐',
  commodity: '원자재',
  fx: '외환',
  etf: 'ETF',
};

export const RANGE_DAYS: Record<Range, number> = {
  '1M': 30,
  '3M': 90,
  '6M': 180,
  '1Y': 365,
  '5Y': 365 * 5,
  MAX: 365 * 30,
};
