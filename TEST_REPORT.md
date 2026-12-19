# ApplyFlow — Test, Database & Security Audit Report

**Last Audited:** 19 December 2026, `22:31 IST` (`17:01 UTC`)  
**Environment:** macOS `27.3` (`arm64`), Node.js `v24.24.0` LTS, npm `11.21.3`, Git `2.54.0`  
**Test DB:** Isolated ephemeral `mongodb-memory-server`  
**Persistent DB Status:** **NOT CONFIGURED** (no `server/.env`, `MONGODB_URI`, local `mongod`, or Docker)

---

## 1. Execution Summary

| Check | Command / Method | Result | Exact Outcome |
| :--- | :--- | :---: | :--- |
| Backend unit + integration suite | `npm --prefix server test` | **PASS** | **14 / 14** tests passed |
| Frontend component suite | `npm --prefix client test` | **PASS** | **5 / 5** tests passed |
| Frontend production build | `npm --prefix client run build` | **PASS** | Built cleanly with Vite 6.4.6 |
| Live API health check | `curl http://localhost:5001/api/health` | **PASS** | `{"success":true,"data":{"status":"ok","service":"applyflow-api","database":"connected",...}}` |
| Live Vite check | `curl http://localhost:5173/` | **PASS** | HTTP `200` |
| Live browser E2E (earlier pass) | Browser verification (`:5173`) | **PASS (15:10 IST)** | 10/10 workflows passed earlier (not re-run after `AuthPage` redirect guard edit) |
| Responsive mobile check (`390×844`) | Earlier browser pass + screenshot | **PASS** | Zero horizontal overflow (`docs/screenshots/dashboard-mobile.png`) |
| Secret & personal-info scan | `git grep --cached` | **PASS** | Zero real `.env`, tokens, keys, or personal paths/emails/names |
| Production-only `npm audit` | `npm --prefix server\|client audit --omit=dev` | **5 nodes** | `server`: `3` (`2` critical, `1` high); `client`: `2` (`1` high, `1` moderate) — see Section 4 |
| Full `npm audit` (prod + dev) | `npm --prefix server\|client audit` | **13 nodes** | `server`: `8` (`3` prod + `5` dev); `client`: `5` (`2` prod + `3` dev) — see Section 4 |

---

## 2. Backend & Frontend Test Coverage

### Backend (`server/tests/api.test.js` — 14/14 PASS)
1. `escapeRegex` escapes special regex characters safely
2. `GET /api/health` returns connected DB and `helmet` `nosniff` header
3. Structured `404` for unknown routes
4. Malformed JSON rejected with `400 INVALID_JSON`
5. Disallowed CORS origin rejected with `403 CORS_DENIED`
6. Register sets `httpOnly` + `SameSite=Lax` JWT cookie, `/me` succeeds, logout clears session
7. Duplicate email registration returns `409 EMAIL_EXISTS`
8. Weak password returns `400`; wrong credentials return `401`
9. Protected routes return `401` when unauthenticated
10. Full Applications CRUD lifecycle (`POST`, `GET`, `PATCH`, `DELETE`)
11. Status filter, ReDoS-safe regex search, sorting, and pagination metadata
12. Invalid ObjectId (`400`), `javascript:` URL (`400`), empty `PATCH` (`400`), reversed date range (`400`)
13. Strict per-user data isolation (`404` across users on read/update/delete/interview-link)
14. Interviews upcoming/past scopes, auto-promotion (`Applied` → `Interview`), live dashboard aggregations, and cascading deletion

### Frontend (`client/src/__tests__/` — 5/5 PASS)
1. `ApplicationModal` shows validation errors for missing required fields and unsafe URLs
2. `ApplicationModal` submits clean trimmed payload when valid
3. `DashboardPage` renders real empty state when 0 applications
4. `DashboardPage` renders error banner cleanly when API fails
5. `ApplicationsPage` lists rows and requires confirmation modal before deleting

---

## 3. Database Verification Status

- **Isolated in-memory MongoDB (`mongodb-memory-server`) — VERIFIED:** All 14 backend tests pass.
- **Persistent MongoDB (Atlas M0 / local `mongod`) — NOT YET CONFIGURED:** No `server/.env` or `MONGODB_URI` exists on this machine yet.
- **Persistence verification helper added:** `server/scripts/verify-persistence.js` (`npm --prefix server run verify:db`) creates a unique temporary user/application/interview, disconnects, reconnects, asserts both survived, and deletes only its own temporary records. Run this once `server/.env` is configured to verify real Atlas persistence without touching user data.

---

## 4. Complete Investigation of All 13 Dependency Advisories

*No blind `npm audit fix --force` was performed because every listed fix is a semver-major upgrade.*

### A. Production Dependencies (`5` package nodes: `3` server + `2` client)

| Scope | Package (Installed) | GHSA / Advisory | Reachability in ApplyFlow | Current Mitigation & Safe Fix Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| `server` (prod, transitive) | `mongodb@6.20.0` (pinned `~6.20.0` by `mongoose@8.24.15`) | `GHSA-qmhq-mh7j-xr7c` (critical, `<7.8.0`): SRV validation redirect | **Low–Moderate on Atlas (`mongodb+srv://`)**; **Not reachable** on `mongodb://127.0.0.1` | Requires DNS hijack to redirect SRV records. No patch exists inside `mongodb@6.x`. **Safe fix:** Plan tested upgrade to `mongoose@9.x` (pulls `mongodb@7.x`) in a dedicated branch. |
| `server` (prod, transitive) | `mongodb@6.20.0` | `GHSA-77w5-j825-v4qm` (high, `>=6.11.0 <6.22.0`): Timeout can expose other users' DB replies | **Low in low-concurrency use**; **real in high-concurrency production** | **`mongodb@6.22.0`** exists in `6.x` (still inside the same major) and patches this specific GHSA, though `mongoose@8.24.15` pins `~6.20.0`. Full clean fix: upgrade to `mongoose@9.x` or validate an override of `mongodb@6.22.0` against Atlas. |
| `server` (prod, transitive) | `mongodb@6.20.0` | `GHSA-c5cf-gf4q-92vj` (moderate, `<7.9.0`): OIDC `ENVIRONMENT` token leak | **Not reachable** | ApplyFlow does **not** use `MONGODB-OIDC` auth (standard SCRAM or local URI only). |
| `server` (prod, direct) | `mongoose@8.24.15` | Wrapper for `mongodb@6.20.0` advisories above | Same as `mongodb@6.20.0` above | Planned major upgrade to `mongoose@9.13.6` with full regression run. |
| `server` (prod, direct) | `zod@3.25.76` | `GHSA-mrhx-c7xc-m3w5` (high, `<4.6.6`): Memory exhaustion on oversized constrained collections | **Not reachable** | Confirmed via grep: zero `z.array()`, `z.set()`, `z.map()`, `z.record()`, or `z.tuple()` schemas exist in `server/src/validators/`. Plus `express.json({ limit: '100kb' })` caps payload size. No `3.x` patch exists (`zod@3.25.76` is latest `3.x`). **Safe fix:** Plan migration to `zod@4.6.7+`. |
| `client` (prod, transitive) | `react-router@6.30.6` | `GHSA-wrjc-x8rr-h8h6` (moderate, `<7.18.0`): Open redirect via backslash in `<Link>`/`useNavigate` | **Not reachable** | No user-controlled URLs passed to `<Link>`/`useNavigate`; added `getSafeRedirectPath()` guard in `AuthPage.jsx` blocking `//`, `\`, `\t`, `\r`, `\n`. |
| `client` (prod, transitive) | `react-router@6.30.6` | `GHSA-337j-9hxr-rhxg` (moderate, `<7.18.0`): Constructor injection via SSR `deserializeErrors()` | **Not reachable** | Client-only Vite SPA; zero SSR hydration or `deserializeErrors()`. |
| `client` (prod, transitive) | `react-router@6.30.6` | `GHSA-7m2v-44vx-v55w` (moderate, `<7.18.3`): Tab-char open redirect in `redirect()` | **Not reachable** | No data-router `redirect()` loaders used. |
| `client` (prod, transitive) | `react-router@6.30.6` | `GHSA-x8j4-g9rr-8j87` (high, `<7.18.3`): Polynomial ReDoS in `matchPath`/`matchRoutes` | **Low (client-local only)** | Only runs in the user's own browser on 6 static routes; cannot DoS the Express server. **Safe fix:** Plan migration to `react-router-dom@7.18.8+` (`react-router-dom@6.30.6` is latest `6.x`). |
| `client` (prod, direct) | `react-router-dom@6.30.6` | Wrapper for `react-router@6.30.6` advisories above | Same as `react-router@6.30.6` above | Planned major upgrade to `react-router-dom@7.18.8+`. |

### B. Development-Only Dependencies (`8` package nodes: `5` server + `3` client)
*Never bundled into `client/dist/` and never required when running `npm start` in production.*

| Scope | Package (Installed) | GHSA(s) | Reachability | Safe Fix |
| :--- | :--- | :--- | :--- | :--- |
| `server` (dev) | `mongodb-memory-server@10.4.3` | Transitive `mongodb` | Dev/test only | Planned upgrade to `12.1.0` |
| `server` (dev) | `mongodb-memory-server-core` | Transitive `mongodb` | Dev/test only | Resolved with `mongodb-memory-server@12.1.0` |
| `server` (dev) | `vitest@3.2.7` | `GHSA-82fw-gwwq-j7x9`, `tinypool` | Local test runner only | Planned upgrade to `vitest@5.1.2` |
| `server` (dev) | `tinypool@<=2.1.1` | `GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr` (RCE via prototype pollution) | Local test runner only | Resolved with `vitest@5.1.2` |
| `server` (dev) | `@vitest/mocker@<=4.1.11` | `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8` | Local test runner only | Resolved with `vitest@5.1.2` |
| `client` (dev) | `vitest@3.2.7` | Same as above | Local test runner only | Planned upgrade to `vitest@5.1.2` |
| `client` (dev) | `tinypool@<=2.1.1` | Same as above | Local test runner only | Resolved with `vitest@5.1.2` |
| `client` (dev) | `@vitest/mocker@<=4.1.11` | Same as above | Local test runner only | Resolved with `vitest@5.1.2` |

---

## 5. Security Controls Verified
- `helmet()` security headers (`x-content-type-options: nosniff` asserted)
- CORS allowlist returning HTTP `403` (`CORS_DENIED`) for disallowed origins
- `bcryptjs` password hashing (cost `12`) + `httpOnly`, `SameSite=Lax`, `Secure` (production) JWT cookies
- Rate limiting on `/api` and stricter on `/api/auth`
- `express.json({ limit: '100kb' })` + strict Zod validation + `ObjectId` checks + `escapeRegex`
- `AuthPage.jsx` `getSafeRedirectPath()` guarding login redirect targets against `//`, `\`, and control chars
- `server/scripts/seed.js` blocked in `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`
- Zero secrets or personal paths/emails staged in Git

---

## 6. CodeZero Review Activities & Backlog Alignment

Five genuine read-only CodeZero (`frigga.code0@2.3.5`) review sessions were logged in [`CODE0_USAGE.md`](CODE0_USAGE.md):
- **Activities 1, 2, 3, and 5:** `COMPLETED` (review/analysis only — **no code modified and no new tests added or executed**).
- **Activity 4 (React Component Debugging & Review):** `PARTIAL — REVIEW COMPLETED, FIXES NOT IMPLEMENTED`.
- **Independent verification:** Findings were checked read-only against the actual source files (non-transactional `deleteMany`/status-update writes, missing `.limit()` on `listInterviews`, local `setHours` date filter, missing model-level email `match:`, validators without `.strict()`, missing `AbortController`, duplicate reload on `page > 1`, `aria-invalid`/`aria-describedby` enhancement opportunities, and test gaps).

---

## 7. Remaining Gaps / Blockers
1. **Optional CodeZero review follow-ups (not implemented):** Recommended backend/frontend improvements and 5 additional test areas are documented as future backlog items in `CODE0_USAGE.md`. *(All 19 existing automated tests pass unchanged.)*
2. **Persistent MongoDB verification (`PENDING`):** Optional Atlas M0 setup + `npm --prefix server run verify:db`.
3. **Git commit author, GitHub push & submission email:** Awaiting user confirmation and explicit approval before publishing/sending.
