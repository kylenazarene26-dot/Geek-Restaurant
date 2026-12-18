-- order-service database (SQLite). Created automatically when order-service starts.
CREATE TABLE IF NOT EXISTS orders (
  order_no TEXT PRIMARY KEY,
  payment_status TEXT NOT NULL DEFAULT 'PENDING',
  fulfillment_status TEXT NOT NULL DEFAULT 'RECEIVED',
  total REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL,
  item_code TEXT NOT NULL,
  item_name TEXT,
  qty INTEGER NOT NULL,
  rate REAL NOT NULL
);
