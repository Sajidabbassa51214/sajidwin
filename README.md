# SajidWin — Full-Stack Gaming & Rewards Platform

**SajidWin** is a complete, self-hostable full-stack web application featuring 6 interactive mini-games, JWT authentication, Wallet (Deposit/Withdraw request workflow), Referral/Agent commission system, and an Admin Control Panel.

> **Important Legal & Payment Note:** Before launching with real money, ensure you comply with local laws and integrate official merchant APIs (JazzCash / EasyPaisa / Bank) with proper KYC and SSL security. Out of the box, deposits and withdrawals use a manual TRX-ID verification queue managed from the Admin Panel.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Socket.IO Client
- **Backend:** Node.js, Express, Socket.IO, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** SQLite (`better-sqlite3` — zero-config default) + PostgreSQL-ready `database/schema.sql`

## Included Games (6)
1. **Wingo (Color Prediction)** — Live 60-second synchronized countdown, Green/Violet/Red & 0–9 betting, Admin result override support.
2. **Aviator / Crash** — Live rising multiplier with manual Cash Out before crash.
3. **Mines** — 5x5 grid, selectable mine count (1–20), progressive multiplier & instant cashout.
4. **Spin Wheel** — 8-segment multiplier wheel (0x to 5x).
5. **Dice Roll** — Adjustable Over/Under target probability & multiplier.
6. **Dragon vs Tiger** — Fast card showdown (Dragon, Tiger, or Tie).

---

## Quick Start (Local or VPS)

### 1. Start Backend
```bash
cd backend
cp .env.example .env
# Edit .env and set a strong JWT_SECRET
npm install
npm start
```
Backend runs on `http://localhost:5000`.
On first run, `db.js` automatically creates `sajidwin.db` and seeds a default Admin account:
- **Phone / Username:** `admin` (or `03000000000`)
- **Password:** `admin123` *(Change immediately after login!)*

### 2. Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173` (with `/api` and `/socket.io` proxied to `:5000`).

### 3. Production Build (VPS / Nginx)
```bash
cd frontend
npm run build
```
Serve `frontend/dist` with Nginx and reverse-proxy `/api` and `/socket.io` to `http://127.0.0.1:5000` (managed by PM2: `pm2 start server.js --name sajidwin-api`).

### 4. Docker Compose (Optional)
```bash
docker-compose up -d --build
```
