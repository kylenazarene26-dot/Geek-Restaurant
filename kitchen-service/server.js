// kitchen-service (Laptop 5, port 3003)
// Job: show the kitchen only PAID orders that still need cooking (no prices, no payment data),
// and move them RECEIVED -> PREPARING -> READY. It has no database; order-service owns the data.
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const { PORT = 3003, KONG_URL, SERVICE_KEY } = process.env;
const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

//sir nibabasa nyo pa po ba? hehehe
async function kong(method, urlPath, body, withKey) {
  const headers = { 'Content-Type': 'application/json' };
  if (withKey) headers['X-Service-Key'] = SERVICE_KEY;
  const r = await fetch(KONG_URL + urlPath, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Kong answered ' + r.status); e.status = r.status; throw e; }
  return j;
}

app.get('/health', (req, res) => res.json({ ok: true, service: 'kitchen-service' }));

// GET /api/v1/kitchen/orders  (oldest first, no prices)
app.get('/api/v1/kitchen/orders', async (req, res) => {
  try {
    const all = await kong('GET', '/api/v1/orders');
    const list = all
      .filter(o => o.payment_status === 'PAID' && ['RECEIVED', 'PREPARING'].includes(o.fulfillment_status))
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || a.order_no.localeCompare(b.order_no))
      .map(o => ({
        order_no: o.order_no,
        fulfillment_status: o.fulfillment_status,
        created_at: o.created_at,
        items: o.items.map(i => ({ item_name: i.item_name, qty: i.qty }))
      }));
    res.json(list);
  } catch (e) {
    res.status(502).json({ error: 'Cannot reach order-service through Kong', detail: e.message });
  }
});

function move(from, to) {
  return async (req, res) => {
    const no = req.params.no;
    try {
      const o = await kong('GET', `/api/v1/orders/${encodeURIComponent(no)}`);
      if (o.payment_status !== 'PAID') return res.status(409).json({ error: 'Order is not paid' });
      if (o.fulfillment_status !== from) return res.status(409).json({ error: `Order must be ${from}, it is ${o.fulfillment_status}` });
      await kong('PATCH', `/api/v1/orders/${encodeURIComponent(no)}/status`, { fulfillment_status: to }, true);
      res.json({ ok: true, order_no: no, fulfillment_status: to });
    } catch (e) {
      res.status(e.status === 404 ? 404 : 502).json({ error: e.message });
    }
  };
}
app.post('/api/v1/orders/:no/preparing', move('RECEIVED', 'PREPARING'));
app.patch('/api/v1/orders/:no/preparing', move('RECEIVED', 'PREPARING'));
app.post('/api/v1/orders/:no/ready', move('PREPARING', 'READY'));
app.patch('/api/v1/orders/:no/ready', move('PREPARING', 'READY'));

app.get('/', (req, res) => res.redirect('/kds.html'));
app.use(express.static(path.join(__dirname, 'public')));
app.listen(PORT, '0.0.0.0', () => console.log('kitchen-service on', PORT));
