-- payment-service database (SQLite). Created automatically when payment-service starts.
-- status moves INVOICED -> ENTRY -> PAID
CREATE TABLE IF NOT EXISTS payments (
  order_no TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  sales_invoice TEXT,
  payment_entry TEXT,
  total REAL,
  cash_received REAL,
  change_given REAL,
  cashier TEXT,
  paid_at TEXT DEFAULT CURRENT_TIMESTAMP
);
