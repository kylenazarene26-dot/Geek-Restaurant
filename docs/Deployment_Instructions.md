# Deployment Instructions

## Requirements
- 5 laptops on one phone hotspot (Wi-Fi client isolation blocks laptops on school Wi-Fi).
- Laptops 1 and 2: Docker Desktop. Laptops 3, 4 and 5: Git and Node.js LTS.
- Never put keys or passwords in GitHub. Use private `.env` files.

## Laptop plan
| Laptop | Runs | Port |
|---|---|---|
| L1 | ERPNext + HRMS (Docker) | 8080 |
| L2 | Kong gateway (Docker) + display-service | 8000, 3004 |
| L3 | order-service | 3001 |
| L4 | payment-service | 3002 |
| L5 | kitchen-service | 3003 |

## 1. Network
1. Connect all laptops to one phone hotspot and forget the old Wi-Fi.
2. Run `ipconfig` on each laptop and note the IPv4 address (10.150.102.x).
3. Set the network profile to Private.
4. Test from another laptop: `ping IP_OF_OTHER_LAPTOP`.

## 2. Laptop 1: ERPNext
```
cd frappe_docker
docker compose -f pwd.yml up -d
```
Open http://localhost:8080. Create the integration user's API key and keep it private. Open the firewall: allow TCP 8080.

## 3. Services (Laptops 3, 4, 5, and display-service on L2)
Open PowerShell in the service folder:
```
npm install
copy .env.example .env
notepad .env
```
Fill in the values in `.env`:
- ERP_KEY and ERP_SECRET (from the L1 member), same SERVICE_KEY on L3, L4, L5.
- KONG_URL=http://IP_L2:8000 (display-service uses http://localhost:8000).

Set the Kong address in `public/config.js`, open the firewall port, then start:
```
npm install -g pm2
pm2 start server.js --name SERVICE_NAME
pm2 list
```
Check `http://localhost:PORT/health` shows `{"ok":true}`.

## 4. Laptop 2: Kong
1. In `kong/kong.yml`, replace `IP_L3`, `IP_L4`, `IP_L5` with the real addresses.
2. In the `kong` folder: `docker compose up -d`
3. After any change: `docker compose restart kong`
4. Allow TCP 8000 and 3004 in the firewall.

## 5. Check it works
```
curl.exe http://IP_L2:8000/api/v1/menu
```
Then run the full journey: kiosk order, cashier payment, kitchen Preparing and Ready, TV display, Stock Balance drops in ERPNext, receipt.

Pages: kiosk `http:// 10.206.65.191:3001/kiosk.html`, POS `http://10.206.65.238:3002/pos.html`, kitchen `http://10.206.65.180:3003/kds.html`, TV `http:// 10.206.65.254:3004/tv.html`.

## 6. If an IP changes
Hotspot restarts change laptop addresses. Run `ipconfig`, then update `kong.yml`, every `.env`, and every `public/config.js`, and restart Kong and the services.
