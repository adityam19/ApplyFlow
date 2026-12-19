# ApplyFlow — Job Application & Placement Tracker

A full-stack **MERN** web application built to help students and job seekers organize job applications, track interview rounds, and monitor real-time recruitment analytics in one clean workspace.

> Built for the **Frigga Cloud Labs — Software Developer Intern** technical assessment.

---

## 1. Problem Statement & Solution

**Problem:** Students and job seekers managing dozens of internship and full-time applications across spreadsheets, emails, and calendar notes routinely lose track of assessment deadlines, recruiter contacts, interview outcomes, and overall conversion progress.

**Solution:** **ApplyFlow** provides a centralized, responsive, database-backed pipeline tracker with:
- Real-time MongoDB-aggregated KPIs and visual charts.
- Structured application CRUD with fast search, multi-filter, sort, and pagination.
- Linked interview scheduling with automatic status promotion (`Applied`/`Assessment` → `Interview`), upcoming/past views, and cascading cleanup.
- Account-scoped data isolation via `httpOnly` JWT cookie authentication.

---

## 2. Features & Functionality

### Dashboard Analytics
- Live KPI cards: **Total Applications**, **Interview Stage**, **Upcoming Interviews**, **Offers & Conversion Rate**, and **Rejections & Rate**.
- **Applications by Status** bar chart and **6-Month Activity Trend** area chart (Recharts, computed dynamically from MongoDB aggregations).
- **Recent Applications** and **Upcoming Interviews** quick-access panels with countdown badges.
- Real empty, loading, and error states with retry support.

### Application Management
- Full create, view, edit, and delete workflows.
- Fields: company, position, location, job type (`Full-time`, `Internship`, `Part-time`, `Contract`), work mode (`On-site`, `Hybrid`, `Remote`), application date, job URL (validated `http://` or `https://`), salary/package, status (`Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`), and notes.
- Inline status switcher on the detail page, confirmation modal before deletion, and toast feedback for every mutation.

### Search, Filtering, Sorting & Pagination
- Debounced, ReDoS-safe case-insensitive search across company, position, and location.
- Filter by recruitment status chips, job type, and application date range (`from` / `to`).
- Sort by application date, company name, status, or last updated.
- Paginated API and UI with accurate total counts.

### Interview Management
- Link interviews to any tracked application with date/time, round name, format, interviewer, outcome (`Scheduled`, `Passed`, `Failed`, `Cancelled`, `Pending`), and notes.
- **Upcoming**, **Past**, and **All** tabs plus outcome filter.
- Quick inline outcome updates and cascading cleanup when a parent application is deleted.

### Security & Reliability
- `bcryptjs` password hashing (cost factor `12`) and `httpOnly`, `SameSite=Lax` JWT session cookies.
- Per-user ownership scoping on every read, update, and delete route.
- Server-side **Zod** validation on all payloads and query strings, `ObjectId` format checks, `helmet` security headers, configured CORS allowlist, `100kb` JSON body cap, and API/auth rate limiting.
- Centralized Express error handling with consistent JSON response envelopes.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide React |
| **Backend** | Node.js (v24 LTS / `>=20`), Express.js 4, Mongoose 8, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `morgan` |
| **Database** | MongoDB (MongoDB Atlas or local `mongod`; `mongodb-memory-server` for isolated tests & zero-setup preview) |
| **Testing** | Vitest, Supertest, `mongodb-memory-server`, React Testing Library, `@testing-library/user-event`, live browser E2E verification |

---

## 4. Application Architecture

```mermaid
flowchart LR
    User["Student / Job Seeker"] --> Client["React + Vite SPA\n(Tailwind CSS, Recharts, Axios)\nPort 5173"]
    Client -- "REST JSON + httpOnly JWT Cookie\n(/api proxy in dev)" --> API["Express.js REST API\n(Helmet, CORS, Rate Limit, Zod)\nPort 5001"]

    subgraph Server["Layered Backend (server/src/)"]
        direction TB
        Routes["Routes"] --> MW["Auth & ObjectId Middleware"] --> Val["Zod Validators"] --> Ctrl["Controllers"] --> Models["Mongoose Models"]
    end

    API --> Server
    Models --> DB[("MongoDB\n(Atlas / Local / In-Memory Preview)")]
```

> Detailed ER diagram, indexes, API contract, and engineering rationale are documented in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Folder Structure

```text
Apply-Flow/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Centralized Axios client & service wrappers
│   │   ├── components/         # Layout, modals, badges, loading/empty/error states
│   │   ├── context/            # AuthContext & ToastContext
│   │   ├── pages/              # Auth, Dashboard, Applications, Detail, Interviews
│   │   ├── utils/              # Constants, status styles, safe URL & date formatters
│   │   └── __tests__/          # Vitest + React Testing Library tests
│   ├── vite.config.js
│   └── package.json
├── server/                     # Express + Mongoose REST API (ESM)
│   ├── scripts/
│   │   ├── seed.js             # Opt-in sample dataset generator
│   │   └── dev-memory-db.js    # Zero-install preview runner with in-memory MongoDB
│   ├── src/
│   │   ├── config/             # Environment config & MongoDB connection
│   │   ├── controllers/        # Auth, Applications, Interviews, Dashboard
│   │   ├── middleware/         # JWT auth, ObjectId check, asyncHandler, errorHandler
│   │   ├── models/             # User, Application, Interview schemas & indexes
│   │   ├── routes/             # RESTful route modules
│   │   ├── utils/              # AppError, apiResponse, escapeRegex
│   │   ├── validators/         # Zod request & query schemas
│   │   ├── app.js              # Express app factory (testable via Supertest)
│   │   └── server.js           # HTTP server bootstrap & graceful shutdown
│   ├── tests/                  # Vitest + Supertest + mongodb-memory-server tests
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   └── screenshots/            # Real screenshots captured from the running app
├── .env.example
├── .gitignore
├── CODE0_USAGE.md              # 5 genuine CodeZero review activities & verification log
├── REQUIREMENTS.md             # Requirements, risks & traceability matrix
├── SETUP_LOG.md                # Actual Mac environment audit & setup log
├── TEST_REPORT.md              # Automated & live E2E test results + audit notes
└── README.md
```

### API Overview (Base Path: `/api`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Server liveness & MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Create user account & set `httpOnly` JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate & set `httpOnly` JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Required | Current authenticated user profile |
| `GET` | `/api/dashboard/stats` | Required | Live KPIs, status counts, 6-month trend, recent apps & upcoming interviews |
| `GET` | `/api/applications` | Required | Search (`q`), filter (`status`, `jobType`, `from`, `to`), sort & paginate |
| `POST` | `/api/applications` | Required | Create a new application |
| `GET` | `/api/applications/:id` | Required | Get application details & linked interviews |
| `PATCH` | `/api/applications/:id` | Required | Update allowed fields |
| `DELETE` | `/api/applications/:id` | Required | Delete application & cascade-delete linked interviews |
| `GET` | `/api/interviews` | Required | List interviews (`scope=upcoming\|past\|all`, `outcome`, `applicationId`) |
| `POST` | `/api/interviews` | Required | Schedule interview (auto-promotes `Applied`/`Assessment` → `Interview`) |
| `PATCH` | `/api/interviews/:id` | Required | Update interview details or outcome |
| `DELETE` | `/api/interviews/:id` | Required | Delete interview |

---

## 5. Setup & Installation Instructions

### Prerequisites
- **Node.js** `>= 20` (developed & verified with Node `v24.24.0` LTS)
- **npm** `>= 10`
- **MongoDB** — either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (recommended), a local `mongod` instance, or the built-in zero-setup `dev:memory` preview runner.

### 1. Install Dependencies

```bash
git clone <your-public-repo-url>
cd Apply-Flow
npm run install:all
```

### 2. Configure Environment Variables

```bash
cp .env.example server/.env
```

Update `server/.env`:
```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/applyflow?retryWrites=true&w=majority
JWT_SECRET=<replace-with-a-strong-random-64-char-secret>
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

Generate a strong `JWT_SECRET` locally:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Note:** On macOS, AirPlay Receiver listens on port `5000`. ApplyFlow defaults to port **`5001`**, and the Vite dev server proxies `/api` to `http://localhost:5001` automatically.

---

## 6. Running the Application

### Option A — Standard Development (with MongoDB Atlas or Local `mongod`)

In terminal 1 (API server):
```bash
npm run dev:server
```

Optional: Load sample demo data (creates `demo@applyflow.dev` / `ApplyFlow#2026` with 10 applications & 5 interviews):
```bash
npm run seed
```

In terminal 2 (React frontend):
```bash
npm run dev:client
```

Open **http://localhost:5173**.

### Option B — Zero-Setup Local Preview (No Local `mongod` or Atlas Needed)

Starts an isolated in-memory MongoDB instance with optional sample demo data:

In terminal 1:
```bash
node server/scripts/dev-memory-db.js --seed
```

In terminal 2:
```bash
npm run dev:client
```

Sign in at **http://localhost:5173** with `demo@applyflow.dev` / `ApplyFlow#2026`, or click **Create one** to register your own account.

### Build & Tests

```bash
# Production frontend build
npm run build

# Run both backend & frontend test suites
npm test

# Individual suites
npm run test:server
npm run test:client
```

Latest verified results (`19 Dec 2026, 22:25 IST`): **14/14 backend tests passed**, **5/5 frontend tests passed**, production build succeeded in `1.07s`, and earlier live browser E2E (`15:10 IST`) passed 10/10 workflows. Automated tests use isolated `mongodb-memory-server`; persistent MongoDB Atlas/local persistence is ready via `MONGODB_URI` once configured. See [`TEST_REPORT.md`](TEST_REPORT.md) for full details and `npm audit` notes.

---

## 7. Screenshots

All screenshots below were captured directly from the live running application (`http://localhost:5173`) against seeded MongoDB data.

### Dashboard (Desktop `1280×800`)
![ApplyFlow Dashboard](docs/screenshots/dashboard-desktop.png)

### Applications Management (Desktop `1280×800`)
![ApplyFlow Applications](docs/screenshots/applications-desktop.png)

### Interviews Hub (Desktop `1280×800`)
![ApplyFlow Interviews](docs/screenshots/interviews-desktop.png)

### Responsive Dashboard (Mobile `390×844`)
![ApplyFlow Mobile Dashboard](docs/screenshots/dashboard-mobile.png)

---

## 8. AI Development Experience — CodeZero Usage

ApplyFlow was scaffolded and tested with **Google Antigravity (`2.42.0`)**, and **five genuine CodeZero VS Code extension (`frigga.code0@2.3.5`) review and analysis sessions** were completed against the repository (https://marketplace.visualstudio.com/items?itemName=frigga.code0).

- **Underlying provider note:** The specific underlying LLM provider used inside CodeZero was not explicitly included in the recorded session summaries, and exact session timestamps/verbatim transcripts were not archived; none have been fabricated.
- **Code edits policy:** All five CodeZero activities were **read-only reviews and analysis** — no source files were modified and no new tests were added or executed during those sessions. Recommendations are clearly separated from implemented features in [`CODE0_USAGE.md`](CODE0_USAGE.md).

### 9. Five Specific CodeZero Activities (`CODE0_USAGE.md`)

1. **Architecture Understanding (`COMPLETED`)** — Inspected the frontend, backend, Express routes, MongoDB models, authentication, validation, security, and testing layout; verified layer separation across the monorepo *(no files modified)*.
2. **Express API Review (`COMPLETED`)** — Inspected `applicationController.js`, `interviewController.js`, `dashboardController.js`, `applicationRoutes.js`, and `errorHandler.js`. Flagged non-transactional cascade delete / multi-step interview creation, status sync edge cases, unbounded interview listing, and server-local timezone date filtering *(recommendations only; no files modified)*.
3. **MongoDB Models & Validation Review (`COMPLETED`)** — Inspected `User.js`, `Application.js`, `Interview.js`, and all three Zod validators. Highlighted model-level email `match:`, referential integrity, compound indexes, explicit timezone validation, URL hostname checks, Zod `.strict()`, and unique-index deployment notes *(recommendations only; no files modified)*.
4. **React Component Debugging & Review (`PARTIAL — REVIEW COMPLETED, FIXES NOT IMPLEMENTED`)** — Inspected `ApplicationModal.jsx`, `ApplicationsPage.jsx`, `ApplicationDetailPage.jsx`, and `services.js`. Identified optional-field handling, stale async responses (no `AbortController`), overlapping/refresh loading states, mutation-toast vs. refresh-failure UX, `aria-invalid`/`aria-describedby` enhancements, responsive header refinements, and duplicate list reloads *(no bugs claimed fixed; no files modified)*.
5. **Backend & Frontend Testing Review (`COMPLETED`)** — Inspected Vitest configs and test suites. Recommended 5 additional test areas: invalid auth payloads, interview ownership/lifecycle, duplicate email & per-user list/dashboard isolation, modal failure/retry, and list/dashboard error recovery *(no new tests added or executed)*.

---

## 10. Known Limitations & Future Improvements

### Known Limitations
- **Follow-up items from CodeZero reviews (not yet implemented):** Non-transactional delete/interview-create writes, unbounded `GET /api/interviews`, server-local date filter end-of-day (`setHours`), optional `AbortController`/duplicate-reload polish, and 5 recommended test additions — full details in [`CODE0_USAGE.md`](CODE0_USAGE.md).
- **Persistent MongoDB not yet verified** on the local dev Mac (automated tests run against `mongodb-memory-server`; Atlas & local setup steps are in [`SETUP_LOG.md`](SETUP_LOG.md)).
- **Major-version dependency advisories:** All 13 `npm audit` nodes (`5` prod + `8` dev) require semver-major upgrades (`mongoose` 8→9, `zod` 3→4, `react-router-dom` 6→7, plus dev-only `mongodb-memory-server` 10→12 and `vitest` 3→5). A full per-GHSA reachability analysis and safe upgrade plan is in [`TEST_REPORT.md`](TEST_REPORT.md).
- **Vite bundle size notice:** Recharts brings the client bundle to ~720 kB (~208 kB gzipped).

### Future Improvements
- Route-level code splitting (`React.lazy`) to shrink initial bundle size.
- Resume/cover-letter attachment storage per application.
- Automated email/calendar reminders for upcoming interviews (`.ics` export).
- CSV/JSON export & import of tracked applications.
- Optional Kanban pipeline view alongside the table view.
- Upgrade to `mongoose@9`, `zod@4`, and `react-router-dom@7` once migration tests are planned.

---

## 11. Documentation Index

- [`REQUIREMENTS.md`](REQUIREMENTS.md) — Extracted assessment requirements, risk register & traceability matrix
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System & ER diagrams, indexes, API design & security decisions
- [`SETUP_LOG.md`](SETUP_LOG.md) — Actual Mac environment audit & setup actions
- [`CODE0_USAGE.md`](CODE0_USAGE.md) — 5 genuine CodeZero review activities & verification log
- [`TEST_REPORT.md`](TEST_REPORT.md) — Automated tests, live E2E checks, bug fixes & security audit
