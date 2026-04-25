CREATE TABLE IF NOT EXISTS watchlist (
  symbol TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  asset_class TEXT NOT NULL CHECK (asset_class IN ('us_stock','kr_stock','crypto','commodity','fx','etf')),
  currency TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ath_cache (
  symbol TEXT PRIMARY KEY,
  ath REAL NOT NULL,
  ath_date INTEGER NOT NULL,
  last_price REAL,
  last_updated INTEGER,
  history_window TEXT
);

CREATE TABLE IF NOT EXISTS alert_state (
  symbol TEXT PRIMARY KEY,
  level TEXT NOT NULL DEFAULT 'none' CHECK (level IN ('none','sixty','half')),
  ratio REAL,
  triggered_at INTEGER,
  acknowledged INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_watchlist_class ON watchlist(asset_class, sort_order);
