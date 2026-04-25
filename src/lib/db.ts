import Database from 'better-sqlite3';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import type {
  AlertLevel,
  AlertRow,
  AssetClass,
  AthSnapshot,
  WatchlistItem,
  WatchlistRow,
} from './types';

const DB_PATH = join(process.cwd(), 'data', 'app.db');
const SCHEMA_PATH = join(process.cwd(), 'src', 'lib', 'schema.sql');

let db: Database.Database | null = null;

function open(): Database.Database {
  if (db) return db;
  if (!existsSync(dirname(DB_PATH))) {
    mkdirSync(dirname(DB_PATH), { recursive: true });
  }
  const conn = new Database(DB_PATH);
  conn.pragma('journal_mode = WAL');
  conn.pragma('foreign_keys = ON');
  const schema = readFileSync(SCHEMA_PATH, 'utf8');
  conn.exec(schema);
  db = conn;
  if (countWatchlist() === 0) {
    seedWatchlist();
  }
  return db;
}

function countWatchlist(): number {
  if (!db) return 0;
  const row = db.prepare('SELECT COUNT(*) AS c FROM watchlist').get() as { c: number };
  return row.c;
}

const SEED: Array<Omit<WatchlistItem, 'createdAt'>> = [
  { symbol: 'AAPL', displayName: 'Apple', assetClass: 'us_stock', currency: 'USD', sortOrder: 1 },
  { symbol: 'NVDA', displayName: 'NVIDIA', assetClass: 'us_stock', currency: 'USD', sortOrder: 2 },
  { symbol: 'TSLA', displayName: 'Tesla', assetClass: 'us_stock', currency: 'USD', sortOrder: 3 },
  { symbol: 'SPY', displayName: 'S&P 500 ETF', assetClass: 'etf', currency: 'USD', sortOrder: 4 },
  { symbol: '005930.KS', displayName: '삼성전자', assetClass: 'kr_stock', currency: 'KRW', sortOrder: 5 },
  { symbol: '000660.KS', displayName: 'SK하이닉스', assetClass: 'kr_stock', currency: 'KRW', sortOrder: 6 },
  { symbol: '035720.KS', displayName: '카카오', assetClass: 'kr_stock', currency: 'KRW', sortOrder: 7 },
  { symbol: '247540.KQ', displayName: '에코프로비엠', assetClass: 'kr_stock', currency: 'KRW', sortOrder: 8 },
  { symbol: 'BTC-USD', displayName: 'Bitcoin', assetClass: 'crypto', currency: 'USD', sortOrder: 9 },
  { symbol: 'ETH-USD', displayName: 'Ethereum', assetClass: 'crypto', currency: 'USD', sortOrder: 10 },
  { symbol: 'GC=F', displayName: '금 선물', assetClass: 'commodity', currency: 'USD', sortOrder: 11 },
  { symbol: 'CL=F', displayName: 'WTI 원유', assetClass: 'commodity', currency: 'USD', sortOrder: 12 },
];

function seedWatchlist(): void {
  if (!db) return;
  const stmt = db.prepare(
    'INSERT INTO watchlist (symbol, display_name, asset_class, currency, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  );
  const now = Date.now();
  const tx = db.transaction(() => {
    for (const it of SEED) {
      stmt.run(it.symbol, it.displayName, it.assetClass, it.currency, it.sortOrder, now);
    }
  });
  tx();
}

export function getWatchlist(): WatchlistRow[] {
  const conn = open();
  const rows = conn
    .prepare(
      `SELECT w.symbol, w.display_name, w.asset_class, w.currency, w.sort_order, w.created_at,
              a.ath, a.ath_date, a.last_price, a.last_updated,
              s.level, s.ratio, s.triggered_at, s.acknowledged
       FROM watchlist w
       LEFT JOIN ath_cache a ON a.symbol = w.symbol
       LEFT JOIN alert_state s ON s.symbol = w.symbol
       ORDER BY w.sort_order ASC`,
    )
    .all() as Array<{
      symbol: string;
      display_name: string;
      asset_class: AssetClass;
      currency: string;
      sort_order: number;
      created_at: number;
      ath: number | null;
      ath_date: number | null;
      last_price: number | null;
      last_updated: number | null;
      level: AlertLevel | null;
      ratio: number | null;
      triggered_at: number | null;
      acknowledged: number | null;
    }>;
  return rows.map((r) => ({
    symbol: r.symbol,
    displayName: r.display_name,
    assetClass: r.asset_class,
    currency: r.currency,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    ath: r.ath,
    athDate: r.ath_date,
    lastPrice: r.last_price,
    changePct: null,
    ratio: r.ratio,
    level: (r.level ?? 'none') as AlertLevel,
    acknowledged: !!r.acknowledged,
  }));
}

export function getWatchlistItem(symbol: string): WatchlistItem | null {
  const conn = open();
  const row = conn
    .prepare(
      'SELECT symbol, display_name, asset_class, currency, sort_order, created_at FROM watchlist WHERE symbol = ?',
    )
    .get(symbol) as {
      symbol: string;
      display_name: string;
      asset_class: AssetClass;
      currency: string;
      sort_order: number;
      created_at: number;
    } | undefined;
  if (!row) return null;
  return {
    symbol: row.symbol,
    displayName: row.display_name,
    assetClass: row.asset_class,
    currency: row.currency,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export function upsertWatchlistItem(item: Omit<WatchlistItem, 'sortOrder' | 'createdAt'>): void {
  const conn = open();
  const max = conn.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM watchlist').get() as { m: number };
  conn
    .prepare(
      `INSERT INTO watchlist (symbol, display_name, asset_class, currency, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(symbol) DO UPDATE SET
         display_name = excluded.display_name,
         asset_class = excluded.asset_class,
         currency = excluded.currency`,
    )
    .run(
      item.symbol,
      item.displayName,
      item.assetClass,
      item.currency,
      max.m + 1,
      Date.now(),
    );
}

export function deleteWatchlistItem(symbol: string): void {
  const conn = open();
  const tx = conn.transaction(() => {
    conn.prepare('DELETE FROM watchlist WHERE symbol = ?').run(symbol);
    conn.prepare('DELETE FROM ath_cache WHERE symbol = ?').run(symbol);
    conn.prepare('DELETE FROM alert_state WHERE symbol = ?').run(symbol);
  });
  tx();
}

export function getAth(symbol: string): AthSnapshot | null {
  const conn = open();
  const row = conn
    .prepare('SELECT symbol, ath, ath_date, last_price, last_updated FROM ath_cache WHERE symbol = ?')
    .get(symbol) as
    | { symbol: string; ath: number; ath_date: number; last_price: number | null; last_updated: number | null }
    | undefined;
  if (!row) return null;
  return {
    symbol: row.symbol,
    ath: row.ath,
    athDate: row.ath_date,
    lastPrice: row.last_price ?? 0,
    lastUpdated: row.last_updated ?? 0,
  };
}

export function setAth(symbol: string, ath: number, athDate: number, historyWindow: string): void {
  const conn = open();
  conn
    .prepare(
      `INSERT INTO ath_cache (symbol, ath, ath_date, history_window)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(symbol) DO UPDATE SET
         ath = CASE WHEN excluded.ath > ath_cache.ath THEN excluded.ath ELSE ath_cache.ath END,
         ath_date = CASE WHEN excluded.ath > ath_cache.ath THEN excluded.ath_date ELSE ath_cache.ath_date END,
         history_window = excluded.history_window`,
    )
    .run(symbol, ath, athDate, historyWindow);
}

export function setLastPrice(symbol: string, price: number, ts: number): void {
  const conn = open();
  // Upsert; if ATH row missing, treat current price as initial ATH.
  conn
    .prepare(
      `INSERT INTO ath_cache (symbol, ath, ath_date, last_price, last_updated)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(symbol) DO UPDATE SET
         last_price = excluded.last_price,
         last_updated = excluded.last_updated,
         ath = CASE WHEN excluded.last_price > ath_cache.ath THEN excluded.last_price ELSE ath_cache.ath END,
         ath_date = CASE WHEN excluded.last_price > ath_cache.ath THEN excluded.last_updated ELSE ath_cache.ath_date END`,
    )
    .run(symbol, price, ts, price, ts);
}

export function getAlertState(symbol: string): AlertRow | null {
  const conn = open();
  const row = conn
    .prepare('SELECT symbol, level, ratio, triggered_at, acknowledged FROM alert_state WHERE symbol = ?')
    .get(symbol) as
    | { symbol: string; level: AlertLevel; ratio: number | null; triggered_at: number | null; acknowledged: number }
    | undefined;
  if (!row) return null;
  return {
    symbol: row.symbol,
    level: row.level,
    ratio: row.ratio ?? 0,
    triggeredAt: row.triggered_at,
    acknowledged: !!row.acknowledged,
  };
}

export function setAlertState(row: AlertRow): void {
  const conn = open();
  conn
    .prepare(
      `INSERT INTO alert_state (symbol, level, ratio, triggered_at, acknowledged)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(symbol) DO UPDATE SET
         level = excluded.level,
         ratio = excluded.ratio,
         triggered_at = excluded.triggered_at,
         acknowledged = excluded.acknowledged`,
    )
    .run(row.symbol, row.level, row.ratio, row.triggeredAt, row.acknowledged ? 1 : 0);
}

export function getActiveAlerts(): AlertRow[] {
  const conn = open();
  const rows = conn
    .prepare(
      `SELECT s.symbol, s.level, s.ratio, s.triggered_at, s.acknowledged
       FROM alert_state s
       INNER JOIN watchlist w ON w.symbol = s.symbol
       WHERE s.level != 'none'
       ORDER BY s.ratio ASC`,
    )
    .all() as Array<{
      symbol: string;
      level: AlertLevel;
      ratio: number;
      triggered_at: number | null;
      acknowledged: number;
    }>;
  return rows.map((r) => ({
    symbol: r.symbol,
    level: r.level,
    ratio: r.ratio,
    triggeredAt: r.triggered_at,
    acknowledged: !!r.acknowledged,
  }));
}

export function ackAlert(symbol: string): void {
  const conn = open();
  conn.prepare('UPDATE alert_state SET acknowledged = 1 WHERE symbol = ?').run(symbol);
}
