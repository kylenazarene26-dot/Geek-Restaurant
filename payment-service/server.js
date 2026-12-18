// payment-service (Laptop 4, port 3002)
// Job: cashier login, take cash payment, create Sales Invoice + Payment Entry in ERPNext,
// then tell order-service (through Kong) that the order is PAID. Also receipts and history.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');

const {
  PORT = 3002, ERP_URL, ERP_KEY, ERP_SECRET, KONG_URL, SERVICE_KEY,
  COMPANY = 'Geek Restaurant', WAREHOUSE = 'Stores - GRS',
  CASH_ACCOUNT = 'Cash - GRS', CUSTOMER = 'Walk-in Customer'
} = process.env;

const db = new Database(path.join(__dirname, 'payments.db'));
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

const today = () => new Date().toISOString().slice(0, 10);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- helpers ----------
async function erp(method, urlPath, body) {
  const r = await fetch(ERP_URL + urlPath, {
    method,
    headers: { Authorization: `token ${ERP_KEY}:${ERP_SECRET}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await r.text();
  let j; try { j = JSON.parse(text); } catch { j = { raw: text }; }
  if (!r.ok) {
    const why = String(j.exception || j._server_messages || j.raw || '').slice(0, 300);
    throw new Error(`ERPNext ${r.status}: ${why}`);
  }
  return j;
}

async function kong(method, urlPath, body, withKey) {
  const headers = { 'Content-Type': 'application/json' };
  if (withKey) headers['X-Service-Key'] = SERVICE_KEY;
  const r = await fetch(KONG_URL + urlPath, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Kong answered ' + r.status); e.status = r.status; throw e; }
  return j;
}

// ---------- cashier sessions (kept in memory) ----------
const sessions = new Map();               // token -> { user, name, exp }
const EIGHT_HOURS = 8 * 3600 * 1000;

function needLogin(req, res, next) {
  const token = (req.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const s = sessions.get(token);
  if (!s || s.exp < Date.now()) return res.status(401).json({ error: 'Please log in' });
  req.cashier = s;
  next();
}

app.get('/health', (req, res) => res.json({ ok: true, service: 'payment-service' }));

// POST /api/v1/auth/login  { usr, pwd }  -> checks the account in ERPNext
app.post('/api/v1/auth/login', async (req, res) => {
  const { usr, pwd } = req.body || {};
  if (!usr || !pwd) return res.status(400).json({ error: 'Enter email and password' });
  try {
    const r = await fetch(ERP_URL + '/api/method/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usr, pwd })
    });
    if (!r.ok) return res.status(401).json({ error: 'Wrong email or password' });
    const j = await r.json();
    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, { user: usr, name: j.full_name || usr, exp: Date.now() + EIGHT_HOURS });
    res.json({ token, name: j.full_name || usr });
  } catch (e) {
    res.status(502).json({ error: 'ERPNext unreachable', detail: e.message });
  }
});

app.post('/api/v1/auth/logout', (req, res) => {
  sessions.delete((req.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  res.json({ ok: true });
});

// ---------- payment ----------
const busy = new Set();   // blocks a second request for the same order while one is running

async function pay(req, res) {
  const no = req.params.no;
  const received = Number(req.body && req.body.amount_received);
  if (busy.has(no)) return res.status(409).json({ error: 'This order is already being paid' });
  busy.add(no);
  try {
    let row = db.prepare('SELECT * FROM payments WHERE order_no=?').get(no);
    if (row && row.status === 'PAID') return res.status(409).json({ error: 'Order already paid' });

    let order;
    try { order = await kong('GET', `/api/v1/orders/${encodeURIComponent(no)}`); }
    catch (e) {
      if (e.status === 404) return res.status(404).json({ error: 'Order not found' });
      return res.status(502).json({ error: 'Cannot read the order', detail: e.message });
    }
    if (order.payment_status !== 'PENDING') return res.status(409).json({ error: 'Order is not waiting for payment' });
    if (!Number.isFinite(received) || received < order.total)
      return res.status(400).json({ error: 'Cash received is less than the total' });

    // Step 1: Sales Invoice (update_stock = 1 takes the items out of the warehouse)
    if (!row) {
      const created = await erp('POST', '/api/resource/Sales%20Invoice', {
        company: COMPANY, customer: CUSTOMER,
        posting_date: today(), due_date: today(),
        update_stock: 1, set_warehouse: WAREHOUSE,
        po_no: no, remarks: 'Order ' + no,
        items: order.items.map(i => ({
          item_code: i.item_code, qty: i.qty, rate: i.rate, warehouse: WAREHOUSE
        }))
      });
      const submitted = await erp('POST', '/api/method/frappe.client.submit', { doc: created.data });
      db.prepare(`INSERT INTO payments (order_no,status,sales_invoice,total,cashier)
                  VALUES (?,?,?,?,?)`).run(no, 'INVOICED', submitted.message.name, order.total, req.cashier.name);
      row = db.prepare('SELECT * FROM payments WHERE order_no=?').get(no);
    }

    // Step 2: Payment Entry (Cash)
    if (row.status === 'INVOICED') {
      const pe = await erp('GET',
        '/api/method/erpnext.accounts.doctype.payment_entry.payment_entry.get_payment_entry' +
        `?dt=Sales%20Invoice&dn=${encodeURIComponent(row.sales_invoice)}`);
      const doc = pe.message;
      doc.mode_of_payment = 'Cash';
      doc.paid_to = CASH_ACCOUNT;
      doc.reference_no = no;
      doc.reference_date = today();
      const ins = await erp('POST', '/api/resource/Payment%20Entry', doc);
      const sub = await erp('POST', '/api/method/frappe.client.submit', { doc: ins.data });
      db.prepare('UPDATE payments SET status=?, payment_entry=? WHERE order_no=?')
        .run('ENTRY', sub.message.name, no);
    }

    // Step 3: only now tell order-service the order is PAID
    await kong('PATCH', `/api/v1/orders/${encodeURIComponent(no)}/status`, { payment_status: 'PAID' }, true);
    const change = Math.round((received - order.total) * 100) / 100;
    db.prepare(`UPDATE payments SET status='PAID', cash_received=?, change_given=?, paid_at=CURRENT_TIMESTAMP
                WHERE order_no=?`).run(received, change, no);

    res.json({ ok: true, order_no: no, payment_status: 'PAID', total: order.total, change });
  } catch (e) {
    console.error('payment failed for', no, e.message);
    res.status(502).json({ error: 'Payment did not finish. You can press Pay again.', detail: e.message });
  } finally {
    busy.delete(no);
  }
}
app.post('/api/v1/orders/:no/payment', needLogin, pay);
app.patch('/api/v1/orders/:no/payment', needLogin, pay);

// POST /api/v1/orders/:no/complete  -> customer has received the food
app.post('/api/v1/orders/:no/complete', needLogin, async (req, res) => {
  const no = req.params.no;
  try {
    const order = await kong('GET', `/api/v1/orders/${encodeURIComponent(no)}`);
    if (order.payment_status !== 'PAID') return res.status(409).json({ error: 'Order is not paid' });
    if (order.fulfillment_status !== 'READY') return res.status(409).json({ error: 'Order is not READY yet' });
    await kong('PATCH', `/api/v1/orders/${encodeURIComponent(no)}/status`, { fulfillment_status: 'COMPLETED' }, true);
    res.json({ ok: true, order_no: no, fulfillment_status: 'COMPLETED' });
  } catch (e) {
    res.status(e.status === 404 ? 404 : 502).json({ error: e.message });
  }
});

// GET /api/v1/payments/history
app.get('/api/v1/payments/history', needLogin, (req, res) => {
  res.json(db.prepare("SELECT * FROM payments WHERE status='PAID' ORDER BY paid_at DESC").all());
});

// GET /api/v1/receipts/:no   printable receipt page (add ?print=1 to open the print dialog)
app.get('/api/v1/receipts/:no', async (req, res) => {
  const no = req.params.no;
  const p = db.prepare("SELECT * FROM payments WHERE order_no=? AND status='PAID'").get(no);
  if (!p) return res.status(404).send('No paid receipt for this order');
  let order;
  try { order = await kong('GET', `/api/v1/orders/${encodeURIComponent(no)}`); }
  catch (e) { return res.status(502).send('Cannot read the order: ' + esc(e.message)); }
  const rows = order.items.map(i =>
    `<tr><td>${esc(i.item_name)}</td><td>${i.qty}</td><td>${i.rate.toFixed(2)}</td><td>${(i.qty * i.rate).toFixed(2)}</td></tr>`).join('');
  res.type('html').send(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt ${esc(no)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font-family:"Courier New",monospace;max-width:380px;margin:20px auto;color:#080808}
h1{text-align:center;margin:0}p.c{text-align:center;margin:2px 0}table{width:100%;border-collapse:collapse;margin:12px 0}
td,th{text-align:left;padding:3px 0;border-bottom:1px dashed #686868}td:nth-child(n+2),th:nth-child(n+2){text-align:right}
.t{font-size:18px;font-weight:bold}button{width:100%;padding:12px;margin-top:14px;background:#961D18;color:#fff;border:0;font-size:16px}
@media print{button{display:none}}</style></head><body>
<h1>Geek Restaurant</h1><p class="c">Official receipt</p>
<p class="c">Order <b>${esc(no)}</b></p><p class="c">${esc(p.paid_at)} (UTC)</p>
<table><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr>${rows}</table>
<p class="t">TOTAL: ${p.total.toFixed(2)}</p>
<p>Cash: ${Number(p.cash_received).toFixed(2)}<br>Change: ${Number(p.change_given).toFixed(2)}</p>
<p>Cashier: ${esc(p.cashier)}<br>Sales Invoice: ${esc(p.sales_invoice)}<br>Payment Entry: ${esc(p.payment_entry)}</p>
<p class="c">Thank you!</p><button onclick="window.print()">Print receipt</button>
${req.query.print ? '<script>window.onload=()=>window.print()</script>' : ''}
</body></html>`);
});

app.get('/', (req, res) => res.redirect('/pos.html'));
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, '0.0.0.0', () => console.log('payment-service on', PORT));
