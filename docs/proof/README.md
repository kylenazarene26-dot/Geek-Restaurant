[Uploading README.md…]()
# Proof of Deployment

This folder holds the evidence that the **Geek Restaurant System** was deployed and tested as a working, multi-machine microservices system. It supports the Final Project and Final Examination requirements for a live demonstration, a separate client machine, and real microservices communicating through an API gateway.

## Contents

| File | Description |
|---|---|
| `Proof_of_Deployment_L4.pdf` | Deployment proof for Laptop 4 (Cashier POS and payment-service). Follows one customer order from the kiosk, through payment and the ERPNext invoice, to the TV display. |

Additional files added to this folder use the pattern `L<laptop number>_<what it shows>.png`, for example `L4_pm2_list.png`.

## What the proof demonstrates

- **Separate machines.** The kiosk, the Cashier POS and the TV display run on different laptops, each on its own port, and were captured on their own machines.
- **Microservices through a gateway.** Requests between services go through the Kong CE gateway on Laptop 2. No service imports code from another.
- **ERP integration.** Each payment creates a Sales Invoice and a Payment Entry in ERPNext, and the invoice number is printed on the receipt.
- **Complete order journey.** Menu selection, order creation, cashier login, cash payment with change, receipt, and the public status display.

## System layout

| Laptop | Role | Port |
|---|---|---|
| L1 | ERPNext + HRMS (Docker) | 8080 |
| L2 | Kong CE gateway (Docker) and display-service | 8000 and 3004 |
| L3 | Kiosk and order-service | 3001 |
| L4 | Cashier POS and payment-service | 3002 |
| L5 | Kitchen display (KDS) and kitchen-service | 3003 |

## Test record in the proof document

| Item | Value |
|---|---|
| Date of capture | 19 December 2026 |
| Order shown end to end | GRS-0008 |
| Order total | 516.00 |
| Cash received / change | 1000.00 / 484.00 |
| ERPNext Sales Invoice | ACC-SINV-2026-00013 |
| Payment method | Cash |
| Cashier account | cashier@geek.local |

## Notes on the evidence

- Screenshots were taken from the running system during testing, not from mock-ups.
- Order numbers use the format `GRS-0000`. The order shown on the TV display was moved to the Preparing column after payment was recorded, following the status rules of the project (payment status and fulfillment status are kept separate).
- No passwords, API keys, tokens or `.env` contents appear in this folder. Credentials are kept in private `.env` files that are excluded from the repository.
