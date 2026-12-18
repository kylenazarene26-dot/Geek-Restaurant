# Geek Restaurant System - System Manual

**Group 7** | Final Project and Final Examination | December 2026

## 1. Introduction

The Geek Restaurant System lets customers order food at a kiosk, lets a cashier take cash payment, lets the kitchen see and prepare paid orders, and shows order numbers on a TV screen. The menu, stock, invoices and payments are stored in ERPNext.

This manual explains what each screen does and how to use it, how an order moves through the system, how to check the reports, and what to do when something goes wrong. For installation steps, see `Deployment_Instructions.md`. For the technical list of requests, see `API_Dictionary.md`.

## 2. System overview

The system is made of small separate programs (microservices). Each one runs on its own laptop with its own port. They never call each other directly: every request goes through the Kong gateway on Laptop 2.

| Part | Laptop | Port | What it does |
|---|---|---|---|
| ERPNext + HRMS | L1 | 8080 | Menu items, stock, Sales Invoices, Payment Entries, user accounts |
| Kong gateway | L2 | 8000 | Single entry point; sends each request to the right service |
| display-service + TV page | L2 | 3004 | Gives the TV the order numbers and their column |
| order-service + kiosk page | L3 | 3001 | Menu and orders, stores orders in its own database |
| payment-service + POS page | L4 | 3002 | Cashier login, cash payment, receipt, history |
| kitchen-service + kitchen page | L5 | 3003 | Shows paid orders to cook; Preparing and Ready buttons |

The diagram below shows how the parts connect.

![Architecture diagram](Architecture_Diagram.png)

## 3. Who uses the system

| User | Uses | Needs a login? |
|---|---|---|
| Customer | Kiosk page (order food, get an order number) | No |
| Cashier | Cashier POS page (take payment, receipt, hand over, history) | Yes (ERPNext account) |
| Kitchen staff | Kitchen page (Start preparing, Mark READY) | No |
| Everyone waiting | TV display page (watch the order number) | No |
| Administrator | ERPNext (menu, stock, users, reports) | Yes |

## 4. How an order moves

Payment status and kitchen status are kept separate. The TV column is worked out from both.

| Payment status | Kitchen status | TV column |
|---|---|---|
| PENDING | RECEIVED | Waiting for payment |
| PAID | RECEIVED or PREPARING | Preparing |
| PAID | READY | Ready - collect |
| PAID | COMPLETED | Removed from the TV |
| CANCELLED | CANCELLED | Removed from the TV |

1. The customer places an order on the kiosk. The order gets a number such as A1001.
2. The cashier takes the cash. The system creates a Sales Invoice (stock goes down) and a Payment Entry in ERPNext, then marks the order PAID.
3. The kitchen sees the paid order, presses Start preparing, then Mark READY.
4. The TV moves the number from Preparing to Ready.
5. The cashier hands over the food and marks the order as handed to the customer. The number leaves the TV.

## 5. User guide

### 5.1 Kiosk (customer)

Open: `http://IP_L3:3001/kiosk.html`

1. The menu loads from ERPNext, grouped as Drinks, Burgers, Fries and Chicken.
2. Tap **+** to add an item and **-** to remove one. The bar at the bottom shows the item count and total.
3. Tap **Place order**. The button is disabled while the order is being sent, so one tap cannot create two orders.
4. A large order number appears. Remember it and pay at the cashier.
5. Tap **Start a new order** for the next customer.

**Menu**

| Item | Group | Price (PHP) |
|---|---|---|
| Iced Coffee, Warm Personality | Drinks | 99 |
| Caramel Coffee | Drinks | 99 |
| Better Latte Than Never | Drinks | 109 |
| Mocha Motion | Drinks | 89 |
| Cheesus Burger | Burgers | 139 |
| Baka Burger | Burgers | 159 |
| Fri-nally, Fries | Fries | 79 |
| Cheesy Does It Fries | Fries | 99 |
| Wing It | Chicken | 159 |
| Crispy Chicken | Chicken | 149 |

### 5.2 Cashier POS

Open: `http://IP_L4:3002/pos.html`

**Log in.** Enter the cashier email (`cashier@geek.local`) and password, then press Log in. The account is checked in ERPNext. A wrong password shows an error. The session lasts 8 hours.

**Take a payment (tab: To pay).**

1. Tap an order on the left. Its items and total appear on the right.
2. Type the cash received. The screen shows the change, or how much is still short.
3. Press **Take payment**. The button stays disabled until the cash covers the total.
4. When it finishes, the receipt opens in a new tab and the print window appears. The order disappears from the To pay list.

If an error appears (for example ERPNext is unreachable), nothing is lost. Press Take payment again. The system continues from the step that did not finish and never charges the same order twice.

**Hand over (tab: Ready to hand over).** When the kitchen marks an order READY it appears here. Tap it and press **Mark as handed to customer**. The number is removed from the TV.

**History (tab: History).** Lists every paid order with total, cash, change, Sales Invoice name and time, plus a Receipt link. The heading shows the number of paid orders and the total sales.

**Receipts.** A receipt shows the order number, items, total, cash, change, cashier, and the ERPNext Sales Invoice and Payment Entry names. Use the Print receipt button on the receipt page.

### 5.3 Kitchen screen

Open: `http://IP_L5:3003/kds.html`

1. Only paid orders appear, oldest first. Prices and payment details are never shown.
2. New orders are labelled New. Press **Start preparing** to move the order to Preparing.
3. When the food is done, press **Mark READY**. The order leaves the kitchen list.
4. The list refreshes by itself every 3 seconds.

### 5.4 TV display

Open: `http://IP_L2:3004/tv.html` and show it full screen.

- Three columns: Waiting for payment, Preparing, Ready - collect.
- Only the order number is shown. There are no prices or customer data.
- The screen refreshes every 2.5 seconds. If it shows "Connection problem", it keeps retrying.

## 6. Reports and history

| Report | Where | Shows |
|---|---|---|
| Payment history | POS page, History tab | Paid orders, totals, receipts |
| Stock Balance | ERPNext: Stock > Stock Balance | Quantity per item (starts at 100, drops after each paid order) |
| Sales Register | ERPNext: Accounts > Sales Register | Every Sales Invoice |
| Payment Entries | ERPNext: Accounts > Payment Entry | Cash payments received |

## 7. Administrator guide

**Menu and prices.** Change them in ERPNext (Item list and Standard Selling Rate). The kiosk reads the menu from ERPNext, so changes appear without editing code. The menu list is kept for up to 20 seconds, so a new price may take that long to appear. Items must be in the groups Drinks, Burgers, Fries or Chicken and must not be disabled.

**Stock.** Opening stock is entered with a Stock Entry (Material Receipt) in the warehouse Stores - GRS. Each paid order lowers stock through its Sales Invoice.

**Users.** The cashier account is `cashier@geek.local` (roles Sales User and Accounts User). An integration account holds the API key used by order-service and payment-service.

**When an IP address changes.** Hotspot restarts change laptop addresses. Run `ipconfig` on every laptop, then update `kong.yml`, every `.env` file and every `public/config.js` file, and restart Kong and the services.

**Starting and stopping.** ERPNext: `docker compose -f pwd.yml up -d` (never use `down -v`, it deletes data). Kong: `docker compose up -d` in the kong folder. Services: `pm2 start server.js --name SERVICE_NAME`, and `pm2 list` to check them.

## 8. Security notes

- API keys, secrets and passwords live only in private `.env` files, which are never uploaded. The repository holds `.env.example` files with empty values.
- Status updates between services need the shared `X-Service-Key`. Without it order-service refuses the request.
- Only a logged-in cashier can take payments, see history or complete orders.
- The kitchen never receives prices or payment data. The TV receives only order numbers.
- The server takes prices from ERPNext when an order is created, so a modified browser cannot change a price.
- Kong port 8001 (admin) accepts connections from its own laptop only.

## 9. Troubleshooting

| Problem | Likely cause | What to do |
|---|---|---|
| Kiosk says it could not load the menu | Kong, order-service or ERPNext is not running, or the address in `config.js` is wrong | Check Kong and the services, and the `KONG_URL` line in `public/config.js` |
| Page cannot be reached from another laptop | Firewall rule missing or network set to Public | Add the firewall rule for that port and set the network profile to Private |
| Payment fails with an ERPNext error | ERPNext down, wrong API key, or a wrong account name | Read the message on screen and the pm2 logs, then press Take payment again |
| Status update fails (401) | `SERVICE_KEY` differs between laptops | Use the same `SERVICE_KEY` in the `.env` of L3, L4 and L5 |
| Request goes to the wrong service | Kong route order or typo in `kong.yml` | Check `docker logs kong-gateway --tail 30` and the paths in `kong.yml` |
| It worked yesterday but not today | Hotspot restarted and IPs changed | Run `ipconfig` and update `kong.yml`, `.env` and `config.js` |
| Docker commands fail | Docker Desktop is not running | Open Docker Desktop and wait for "Engine running" |
| Kitchen does not show an order | Order is not paid yet | Take payment at the POS first |

## 10. Glossary

| Term | Meaning |
|---|---|
| Microservice | A small program that does one job and runs on its own port |
| Kong / gateway | The front door every request passes through |
| ERPNext | Business software that stores items, stock, invoices and payments |
| Sales Invoice | ERPNext record of a sale; it lowers stock |
| Payment Entry | ERPNext record of money received |
| pm2 | A tool that keeps a service running and lists running services |
| Order number | Code such as A1001 that identifies an order |
