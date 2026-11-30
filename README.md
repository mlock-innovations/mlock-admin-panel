# mlock-admin-panel

The MLock staff panel: stations, lockers, bookings, payments, refunds, coupons, notifications, kiosks, admin users and roles. Next.js 15 (App Router), React, TypeScript, Tailwind CSS with shadcn/ui.

**Which branch:** work from `feature/admin-panel-snapshot-2026-11-12`. As of 30 Nov 2026 the default branch `main` is months behind and should not be used.

Part of a five-repo system. **Full setup guide: see the `mlock-backend` README.** Start the backend first and create the first admin there. This app needs no third-party accounts of its own; only the backend.

## How it works

The browser only talks to this app. This app's server side (`app/api/...`, `lib/*proxy*`, `lib/backend-fetch.ts`) calls the backend and forwards the admin's login cookie (`mlock_admin_token`, HttpOnly). `middleware.ts` runs on every request: IP rule, same-origin check for changes, then it checks the login token.

## Run it

Needs Node 24.
```bash
npm ci
cp .env.example .env.local     # then fill it in (see below)
npm run dev                    # http://localhost:3000
```
Log in with the account you made with `npm run bootstrap:first-admin` in the backend, then enrol MFA.

## Settings (`.env.local`, git-ignored)

| Name | What it is |
|---|---|
| `NEXT_PUBLIC_ADMIN_API_URL` | Backend address. Locally `http://localhost:3100`. The code's fallback is `http://localhost:3010`, which is **wrong** for the current backend, so always set it. `ADMIN_API_URL`, if set, is read first on the server |
| `ADMIN_JWT_SECRET` | Must be the **same value as the backend's** `ADMIN_JWT_SECRET`. The middleware uses it to check the admin session token. Without it every page returns 503 |
| `ADMIN_PANEL_ORIGIN` | The panel's own address, for the same-origin check. Locally `http://localhost:3000` |
| `PANEL_FORWARD_SECRET` | Optional locally. Must equal the backend's `PANEL_FORWARD_SECRET`. It lets audit logs record the real visitor IP and browser |
| `ADMIN_IP_ALLOWLIST`, `ADMIN_PROXY_SECRET` | Production access rules (see `lib/security`). In production the panel refuses requests unless these are configured |
| `STATION_SEARCH_SERVICE_URL` | See Known gaps. Set it to the backend address |

## Scripts

`npm run dev`, `npm run build`, `npm start`, `npm run lint`, `npm test` (vitest).

## Folder map

`app/` pages and API routes, `features/` one folder per admin area, `components/`, `lib/` (proxy, auth, security), `hooks/`, `utils/`, `types/`, `styles/`, `middleware.ts`, `tests/`.

## Git rules

No direct commits to `pre-stage`, `staging` or `main`; open a pull request. Never commit `.env*` files.

## Known gaps

- `app/api/admin/amenity-types/route.ts` still calls the **old station-search microservice** (`STATION_SEARCH_SERVICE_URL`, default `http://localhost:3002`). The backend now serves `GET /api/v1/amenity-types` itself, so set `STATION_SEARCH_SERVICE_URL` to the backend address. The proper fix is to change that route to use `backendFetch` with the backend URL and delete the old setting.
- The repo has no CI. Run `npm run lint`, `npm test` and `npm run build` before opening a PR.
