# Mandob GO — Desktop (Windows)

Supervisor app built with **Electron + React + TypeScript** (Phase 08).

## Stack

- Electron main process: `electron/main.cjs` (+ `preload.cjs`).
- Renderer: React + Vite (`src/`).

## Scripts

```bash
npm install
npm run dev        # Vite + Electron (loads http://localhost:5173)
npm run build      # tsc + vite build -> dist/
npm start          # run Electron against built dist (production mode)
```

## Configuration

- API base URL: `VITE_API_BASE` (defaults to `http://localhost:3000/api/v1`).
- In production (`npm start`), Electron loads `dist/index.html`.

## Features

- Login (username/phone + password) → stores access token.
- Dashboard: profile, summary stats, recent orders and trips (via `/reports/summary`, `/orders`, `/trips`).
- Logout clears the token.

> Requires the API running (`apps/api`) and a seeded admin (`admin` / `MandobAdmin@2026!`).
