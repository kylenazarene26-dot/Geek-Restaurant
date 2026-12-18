# API Dictionary

Base URL: `10.150.102.254`

Every request goes through the Kong gateway. Replies are JSON unless noted.

## Status values
| Field | Allowed values |
|---|---|
| payment_status | PENDING, PAID, CANCELLED |
| fulfillment_status | RECEIVED, PREPARING, READY, COMPLETED, CANCELLED |

## 1. order-service (port 3001)

### GET /api/v1/menu
Returns the menu read from ERPNext.
- Response 200: `[{"item_code":"BEEF-BURG01","item_name":"Baka Burger","item_group":"Burgers","standard_rate":159}]`
- Error 502: ERPNext unreachable

### POST /api/v1/orders
Creates an order. Prices are taken from ERPNext, not from the request.
- Body: `{"items":[{"item_code":"BEEF-BURG01","qty":2}]}`
- Response 201: `{"order_no":"A1001","payment_status":"PENDING","fulfillment_status":"RECEIVED","total":318}`
- Error 400: empty cart, unknown item, or bad quantity

### GET /api/v1/orders
Returns all orders, each with its items.

### GET /api/v1/orders/{order_no}
Returns one order with its items.
- Error 404: order not found

### PATCH /api/v1/orders/{order_no}/status
Service-to-service only. Header `X-Service-Key` is required.
- Body: `{"payment_status":"PAID"}` or `{"fulfillment_status":"READY"}`
- Response 200: `{"ok":true}`
- Error 401: missing or wrong key. Error 404: order not found

## 2. payment-service (port 3002)

### POST /api/v1/auth/login
Checks the cashier account in ERPNext.
- Body: `{"usr":"cashier@geek.local","pwd":"..."}`
- Response 200: `{"token":"...","name":"Cashier"}`
- Error 401: wrong email or password

### POST /api/v1/auth/logout
Header: `Authorization: Bearer TOKEN`. Ends the session.

### POST /api/v1/orders/{order_no}/payment
Takes cash. Also accepted as PATCH. Header: `Authorization: Bearer TOKEN`.
- Body: `{"amount_received":500}`
- What it does: creates a Sales Invoice (stock goes down), creates a Payment Entry (Cash), then sets the order to PAID.
- Response 200: `{"ok":true,"order_no":"A1001","payment_status":"PAID","total":318,"change":182}`
- Error 400: cash is less than the total
- Error 404: order not found
- Error 409: order already paid, or a payment is already in progress
- Error 502: ERPNext or Kong unreachable (pressing Pay again is safe)

### POST /api/v1/orders/{order_no}/complete
Marks the order handed to the customer. Header: `Authorization: Bearer TOKEN`.
- Response 200: `{"ok":true,"order_no":"A1001","fulfillment_status":"COMPLETED"}`
- Error 409: order is not paid, or not READY

### GET /api/v1/payments/history
Lists all paid orders. Header: `Authorization: Bearer TOKEN`.
- Response 200: `[{"order_no":"A1001","total":318,"cash_received":500,"change_given":182,"sales_invoice":"...","payment_entry":"...","paid_at":"..."}]`

### GET /api/v1/receipts/{order_no}
Returns a printable receipt page (HTML). Add `?print=1` to open the print dialog.
- Error 404: no paid receipt for this order

## 3. kitchen-service (port 3003)

### GET /api/v1/kitchen/orders
Returns PAID orders that are RECEIVED or PREPARING, oldest first. No prices or payment fields.
- Response 200: `[{"order_no":"A1001","fulfillment_status":"RECEIVED","items":[{"item_name":"Baka Burger","qty":2}]}]`

### POST /api/v1/orders/{order_no}/preparing
Also accepted as PATCH. Moves RECEIVED to PREPARING.
- Error 409: order not paid, or not RECEIVED

### POST /api/v1/orders/{order_no}/ready
Also accepted as PATCH. Moves PREPARING to READY.
- Error 409: order not paid, or not PREPARING

## 4. display-service (port 3004)

### GET /api/v1/display/orders
Returns only the order number and TV column. No prices or customer data.
- Response 200: `[{"order_no":"A1001","column":"PREPARING"}]`
- Column is PAYMENT, PREPARING or READY. COMPLETED and CANCELLED orders are left out.

## Error codes
| Code | Meaning |
|---|---|
| 400 | Bad input |
| 401 | Not logged in, or wrong service key |
| 404 | Not found |
| 409 | Wrong state (already paid, not ready) |
| 502 | Another system is unreachable |
