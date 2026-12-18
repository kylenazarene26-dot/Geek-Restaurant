# Members and Responsibilities

**Group 7** - Geek Restaurant System

## Work distribution
| Laptop | Runs | Port | Owner |
|---|---|---|---|
| L1 | ERPNext + HRMS (Docker #1) | 8080 | Impreso |
| L2 | Kong CE gateway (Docker #2) + display-service + TV page | 8000 / 3004 | Pajarillo, Sarmiento |
| L3 | Kiosk app + order-service (Node/Express + SQLite) | 3001 | Untalan |
| L4 | Cashier POS app + payment-service | 3002 | Domalaon |
| L5 | Kitchen app (KDS) + kitchen-service | 3003 | Cruz |

## Responsibilities

### Impreso - Laptop 1 (ERPNext + HRMS)
- Install and run ERPNext and HRMS in Docker.
- Create the company, the 10 menu items, item groups and opening stock (100 each).
- Create the users (cashier, kitchen, integration) and the API key used by the services.
- Provide the Stock Balance, Sales Invoice and Payment Entry screenshots as proof.

### Pajarillo and Sarmiento - Laptop 2 (Kong gateway, display-service, TV page)
- Install and run the Kong gateway in Docker and keep `kong.yml` up to date with the real IP addresses.
- Build and run display-service and the TV page (order numbers and columns only).
- Open the firewall ports 8000 and 3004 and keep the Docker setup working.

### Untalan - Laptop 3 (kiosk and order-service)
- Build and run order-service: menu from ERPNext, order creation, order numbers, status updates.
- Build the kiosk page where customers choose food and place orders.
- Maintain the order database (`schema.sql`).

### Domalaon - Laptop 4 (cashier POS and payment-service), documentation and GitHub
- Build and run payment-service and the cashier POS page: cashier login, cash payment, Sales Invoice and Payment Entry in ERPNext, receipts and history.
- Handle the documentary requirements for the group submission: README, API Dictionary, architecture diagram, system manual, database scripts, deployment instructions, and this members list.
- Manage the GitHub repository: create the folders, upload the source code and documents, and prepare the final ZIP for Google Classroom.
- Handle other technical tasks for the group, and check that no keys, passwords or `.env` files are submitted.

### Cruz - Laptop 5 (kitchen app and kitchen-service)
- Build and run kitchen-service: paid orders only, no prices, Preparing and Ready updates.
- Build the kitchen screen (KDS).

## Shared by the whole group
- Test the full journey from a separate client machine: login, menu, order, payment, kitchen, inventory change, receipt, report.
- Capture proof of deployment (hostname, ipconfig, docker ps, pm2 list, logs) and add it to `docs/proof/`.
- Keep the bug log and test results up to date.
