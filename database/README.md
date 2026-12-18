# Database scripts

The system uses two small SQLite databases and one ERPNext database.

| Database | Script | Owner |
|---|---|---|
| orders, order_items | `order_service_schema.sql` | order-service |
| payments | `payment_service_schema.sql` | payment-service |
| Items, stock, invoices, payments (ERPNext) | set up in the ERPNext screens | ERPNext (Laptop 1) |

The SQLite tables are created automatically the first time each service starts, using the `schema.sql` file inside its own folder. The files here are copies for easy reading.

ERPNext data (company, 10 menu items, opening stock of 100 each, users) is described in `erpnext/README.md`.
