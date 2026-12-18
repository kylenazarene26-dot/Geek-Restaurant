// display-service (Laptop 2, port 3004)
// Job: give the TV only the order number and which column it belongs to.
// No prices, no customer data. COMPLETED and CANCELLED orders are removed.
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const { PORT = 3004, KONG_URL = 'http://localhost:8000' } = process.env;
const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

app.get('/health', (req, res) => res.json({ ok: true, service: 'display-service' }));

function column(o) {
  if (o.payment_status === 'CANCELLED' || o.fulfillment_status === 'CANCELLED') return null;
  if (o.fulfillment_status === 'COMPLETED') return null;
  if (o.payment_status === 'PENDING') return 'PAYMENT';
  if (o.payment_status === 'PAID' && o.fulfillment_status === 'READY') return 'READY';
  if (o.payment_status === 'PAID') return 'PREPARING';   // RECEIVED or PREPARING
  return null;
}

// GET /api/v1/display/orders
app.get('/api/v1/display/orders', async (req, res) => {
  try {
    const r = await fetch(KONG_URL + '/api/v1/orders');
    if (!r.ok) throw new Error('Kong answered ' + r.status);
    const all = await r.json();
    res.json(all.map(o => ({ order_no: o.order_no, column: column(o) })).filter(o => o.column));
  } catch (e) {
    res.status(502).json({ error: 'Cannot reach order-service through Kong', detail: e.message });
  }
});

app.get('/', (req, res) => res.redirect('/tv.html'));
app.use(express.static(path.join(__dirname, 'public')));
app.listen(PORT, '0.0.0.0', () => console.log('display-service on', PORT));
