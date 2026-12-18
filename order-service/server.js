// order-service (Laptop 3, port 3001)
// Job: serve the menu (read from ERPNext) and store orders in its own SQLite database.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'orders.db'));
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

const PAYMENT_STATUSES = ['PENDING', 'PAID', 'CANCELLED'];
const FULFILLMENT_STATUSES = ['RECEIVED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'];
const erpHeaders = {
  Authorization: `token ${process.env.ERP_KEY}:${process.env.ERP_SECRET}`
};

// Read the menu from ERPNext (never hard-coded). Cached for 20 seconds.
let menuCache = { at: 0, data: [] };
async function getMenu() {
  if (Date.now() - menuCache.at < 20000) return menuCache.data;
  const filters = encodeURIComponent(JSON.stringify([
    ['item_group', 'in', ['Drinks', 'Burgers', 'Fries', 'Chicken']],
    ['disabled', '=', 0]
  ]));
  const fields = encodeURIComponent(JSON.stringify(
    ['item_code', 'item_name', 'item_group', 'standard_rate']));
  const r = await fetch(
    `${process.env.ERP_URL}/api/resource/Item?filters=${filters}&fields=${fields}&limit_page_length=200`,
    { headers: erpHeaders });
  if (!r.ok) throw new Error('ERPNext answered ' + r.status);
  const j = await r.json();
  menuCache = { at: Date.now(), data: j.data };
  return j.data;
}

app.get('/health', (req, res) => res.json({ ok: true, service: 'order-service' }));

// GET /api/v1/menu
app.get('/api/v1/menu', async (req, res) => {
  try {
    res.json(await getMenu());
  } catch (e) {
    res.status(502).json({ error: 'ERPNext unreachable', detail: e.message });
  }
});

// POST /api/v1/orders   body: { items: [ { item_code, qty } ] }
// Prices and names are taken from ERPNext, not from the browser.
app.post('/api/v1/orders', async (req, res) => {
  const items = req.body && req.body.items;
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ error: 'Cart is empty' });

  let menu;
  try { menu = await getMenu(); }
  catch (e) { return res.status(502).json({ error: 'ERPNext unreachable', detail: e.message }); }

  const lines = [];
  for (const i of items) {
    const m = menu.find(x => x.item_code === i.item_code);
    const qty = Number(i.qty);
    if (!m) return res.status(400).json({ error: 'Unknown item: ' + i.item_code });
    if (!Number.isInteger(qty) || qty < 1 || qty > 50)
      return res.status(400).json({ error: 'Invalid quantity for ' + i.item_code });
    lines.push({ item_code: m.item_code, item_name: m.item_name, qty, rate: m.standard_rate });
  }
  const total = lines.reduce((s, l) => s + l.qty * l.rate, 0);

  const last = db.prepare(
    "SELECT COALESCE(MAX(CAST(SUBSTR(order_no,2) AS INTEGER)),1000) AS n FROM orders").get().n;
  const order_no = 'A' + (last + 1);

  db.transaction(() => {
    db.prepare('INSERT INTO orders (order_no,total) VALUES (?,?)').run(order_no, total);
    const ins = db.prepare(
      'INSERT INTO order_items (order_no,item_code,item_name,qty,rate) VALUES (?,?,?,?,?)');
    lines.forEach(l => ins.run(order_no, l.item_code, l.item_name, l.qty, l.rate));
  })();

  res.status(201).json({
    order_no, payment_status: 'PENDING', fulfillment_status: 'RECEIVED', total
  });
});

// GET /api/v1/orders/:no
app.get('/api/v1/orders/:no', (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE order_no=?').get(req.params.no);
  if (!o) return res.status(404).json({ error: 'Order not found' });
  o.items = db.prepare('SELECT * FROM order_items WHERE order_no=?').all(o.order_no);
  res.json(o);
});

// GET /api/v1/orders  (list, each order includes its items)
app.get('/api/v1/orders', (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at, order_no').all();
  const items = db.prepare('SELECT * FROM order_items').all();
  orders.forEach(o => { o.items = items.filter(i => i.order_no === o.order_no); });
  res.json(orders);
});

// PATCH /api/v1/orders/:no/status  (service to service, needs X-Service-Key)
app.patch('/api/v1/orders/:no/status', (req, res) => {
  if (!process.env.SERVICE_KEY || req.get('X-Service-Key') !== process.env.SERVICE_KEY)
    return res.status(401).json({ error: 'Unauthorized' });
  const { payment_status, fulfillment_status } = req.body || {};
  if (payment_status && !PAYMENT_STATUSES.includes(payment_status))
    return res.status(400).json({ error: 'Bad payment_status' });
  if (fulfillment_status && !FULFILLMENT_STATUSES.includes(fulfillment_status))
    return res.status(400).json({ error: 'Bad fulfillment_status' });
  const r = db.prepare(`UPDATE orders SET
      payment_status=COALESCE(?,payment_status),
      fulfillment_status=COALESCE(?,fulfillment_status)
      WHERE order_no=?`)
    .run(payment_status ?? null, fulfillment_status ?? null, req.params.no);
  if (!r.changes) return res.status(404).json({ error: 'Order not found' });
  res.json({ ok: true });
});

app.get('/', (req, res) => res.redirect('/kiosk.html'));
app.use(express.static(path.join(__dirname, 'public')));

app.listen(process.env.PORT || 3001, '0.0.0.0',
  () => console.log('order-service on', process.env.PORT || 3001));
