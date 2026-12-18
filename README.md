# Geek Restaurant System

A restaurant ordering system for our final project. Customers order at a kiosk, the cashier takes cash, the kitchen cooks, and a TV shows each order number moving from "Waiting for payment" to "Preparing" to "Ready".

## What the system does
1. **Kiosk** - the customer picks food from the menu and gets an order number (A1001, A1002...).
2. **Cashier POS** - the cashier logs in, takes cash, and the receipt prints.
3. **Kitchen screen** - the kitchen sees paid orders and marks them Preparing, then Ready.
4. **TV display** - shows order numbers only (no prices or names).
5. **ERPNext** - the business software that stores the menu, stock and invoices. Stock goes down when an order is paid.

## The parts (microservices)
Each part is a small separate program with its own folder and port.

| Part | Folder | Port | Job |
|---|---|---|---|
| order-service | `order-service/` | 3001 | Menu and orders, kiosk page |
| payment-service | `payment-service/` | 3002 | Cashier login, payment, receipt, history, POS page |
| kitchen-service | `kitchen-service/` | 3003 | Kitchen orders, kitchen page |
| display-service | `display-service/` | 3004 | TV data, TV page |
| Kong gateway | `kong/` | 8000 | One front door. All parts talk through it |
| ERPNext | (separate) | 8080 | Menu, stock, invoices, payments |

## How an order moves
| Payment | Kitchen status | TV column |
|---|---|---|
| PENDING | RECEIVED | Waiting for payment |
| PAID | RECEIVED or PREPARING | Preparing |
| PAID | READY | Ready |
| PAID | COMPLETED | Removed |

## Who does what
| Member | Part |
|---|---|
| Kyle Nazarene Impreso | ERPNext |
| Klyth Zyrille Pajarillo | Kong gateway |
| Joshua Miguel Untalan | order-service and kiosk |
| Allen Domalaon | payment-service and cashier POS |
| Marcus Carlo Cruz | kitchen-service and kitchen screen |
| Kurt Ezekiel Sarmiento | display-service and TV |

## Running the system
Running the services needs a computer with Node.js and Docker. The member who has that computer runs their own part and follows the steps in `docs/Deployment_Instructions.md`. Secrets (keys, passwords) go only in private `.env` files and are never uploaded.

## Folder map
- `docs/` - API dictionary, bug log, test results, `proof/` screenshots
- `database/` - database scripts (`schema.sql` files)
- `kong/` - gateway settings
- one folder per service (see the table above)

## Documents
- `docs/API_Dictionary.md` - every endpoint
- `docs/Bug_Log.md` - problems found and fixed
- `docs/Test_Results.md` - test table
- `docs/Members_and_Responsibilities.md` - who did what
