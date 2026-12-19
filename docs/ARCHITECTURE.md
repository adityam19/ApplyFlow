# ApplyFlow — System Architecture

## 1. High-Level Overview

ApplyFlow is a modular MERN monorepo separating the React single-page application (`client/`) from the RESTful Express + MongoDB backend (`server/`).

```mermaid
flowchart LR
    User["Student / Job Seeker"] --> Browser["React + Vite SPA\n(Tailwind CSS, Recharts, Axios)\nPort 5173 (dev)"]
    Browser -- "REST JSON + httpOnly JWT Cookie\n(/api proxy in dev)" --> API["Express.js REST API\n(Helmet, CORS, Rate Limit, Zod)\nPort 5001"]

    subgraph ServerLayers["Server Architecture (server/src/)"]
        direction TB
        Routes["Routes\n(auth, applications, interviews, dashboard)"]
        MW["Middleware\n(auth, validateObjectId, errorHandler)"]
        Val["Zod Validators"]
        Ctrl["Controllers"]
        Models["Mongoose Models\n(User, Application, Interview)"]
        Routes --> MW --> Val --> Ctrl --> Models
    end

    API --> Routes
    Models --> DB[("MongoDB\n(Atlas or Local mongod /\nmongodb-memory-server for tests)")]
```

## 2. Folder Structure

```text
Apply-Flow/
├── client/                     # React 18/19 + Vite + Tailwind CSS + Recharts
│   ├── src/
│   │   ├── api/                # Centralized Axios client & resource services
│   │   ├── components/         # Reusable UI primitives, layout, modals, charts
│   │   ├── context/            # AuthContext (session state) & ToastContext
│   │   ├── pages/              # Dashboard, Applications, Detail, Interviews, Auth
│   │   ├── utils/              # Formatters, status styles, validators
│   │   └── __tests__/          # Vitest + React Testing Library tests
│   ├── index.html
│   ├── vite.config.js          # Dev proxy (/api -> http://localhost:5001) + Vitest config
│   └── package.json
├── server/                     # Node.js + Express.js + Mongoose (ESM)
│   ├── scripts/                # seed.js (opt-in demo data), dev-memory-db.js (zero-install dev helper)
│   ├── src/
│   │   ├── config/             # env.js, db.js
│   │   ├── controllers/        # auth, application, interview, dashboard
│   │   ├── middleware/         # auth, validateObjectId, errorHandler, asyncHandler
│   │   ├── models/             # User.js, Application.js, Interview.js
│   │   ├── routes/             # Express routers
│   │   ├── utils/              # AppError.js, apiResponse.js, escapeRegex.js
│   │   ├── validators/         # Zod request & query schemas
│   │   ├── app.js              # Express app factory (testable via Supertest)
│   │   └── server.js           # HTTP server bootstrap & graceful shutdown
│   ├── tests/                  # Vitest + Supertest + mongodb-memory-server suites
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   └── screenshots/            # Real captured application screenshots
├── .env.example
├── .gitignore
├── CODE0_USAGE.md
├── REQUIREMENTS.md
├── SETUP_LOG.md
├── TEST_REPORT.md
└── README.md
```

## 3. Data Models (Mongoose)

```mermaid
erDiagram
    USER ||--o{ APPLICATION : owns
    USER ||--o{ INTERVIEW : owns
    APPLICATION ||--o{ INTERVIEW : has

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        date createdAt
        date updatedAt
    }

    APPLICATION {
        ObjectId _id PK
        ObjectId userId FK
        string company
        string position
        string location
        enum jobType
        enum workMode
        date appliedDate
        string jobUrl
        string salary
        enum status
        string notes
        date createdAt
        date updatedAt
    }

    INTERVIEW {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId applicationId FK
        date scheduledAt
        string round
        enum format
        string interviewer
        string notes
        enum outcome
        date createdAt
        date updatedAt
    }
```

### Indexes
- `User`: unique index on `{ email: 1 }`
- `Application`: `{ userId: 1, status: 1, appliedDate: -1 }`, `{ userId: 1, company: 1, position: 1 }`
- `Interview`: `{ userId: 1, scheduledAt: 1 }`, `{ userId: 1, applicationId: 1 }`

### Enumerations
- `Application.status`: `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`
- `Application.jobType`: `Full-time`, `Internship`, `Part-time`, `Contract`
- `Application.workMode`: `On-site`, `Hybrid`, `Remote`
- `Interview.format`: `Phone`, `Video`, `Technical`, `System Design`, `HR`, `On-site`, `Take-home`, `Other`
- `Interview.outcome`: `Scheduled`, `Passed`, `Failed`, `Cancelled`, `Pending`

## 4. API Design

Base path: `/api`

All successful responses return:
```json
{ "success": true, "data": { ... }, "meta": { ... } }
```

All error responses return:
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }
```

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Server liveness & MongoDB connection state |
| `POST` | `/api/auth/register` | Public | Create account, hash password (`bcryptjs`), set `httpOnly` JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate credentials, issue `httpOnly` JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Required | Return current authenticated user profile |
| `GET` | `/api/dashboard/stats` | Required | Aggregated KPIs, status distribution, monthly trend, upcoming interviews, recent apps |
| `GET` | `/api/applications` | Required | Paginated list with search (`q`), `status`, `jobType`, `workMode`, `from`, `to`, `sort`, `order` |
| `POST` | `/api/applications` | Required | Create application |
| `GET` | `/api/applications/:id` | Required | Get single application + its interviews |
| `PATCH` | `/api/applications/:id` | Required | Update allowed fields only (validated by Zod) |
| `DELETE` | `/api/applications/:id` | Required | Delete application & cascade-delete associated interviews |
| `GET` | `/api/interviews` | Required | List interviews with `scope=upcoming|past|all`, `outcome`, `applicationId` |
| `POST` | `/api/interviews` | Required | Create interview linked to an application owned by the user |
| `PATCH` | `/api/interviews/:id` | Required | Update interview details or outcome |
| `DELETE` | `/api/interviews/:id` | Required | Delete interview |

## 5. Key Engineering & Security Decisions

1. **Port `5001` instead of `5000`:** On macOS, AirPlay Receiver listens on TCP port `5000` (`commplex-main`). Defaulting the API to `5001` prevents startup collisions out of the box.
2. **`httpOnly` JWT Cookie Auth:** Storing JWTs in `httpOnly`, `SameSite=Lax` cookies (`Secure` in production) protects tokens from `localStorage` XSS exposure while remaining simple and standard for a same-origin proxied SPA.
3. **Strict Server-Side Validation (Zod):** Every body and query string is parsed through Zod with explicit whitelisting to prevent mass assignment, malformed dates, invalid URL schemes (`javascript:`), and oversized payloads.
4. **ReDoS-Safe Search:** Search terms are regex-escaped before building case-insensitive MongoDB `$regex` filters.
5. **Per-User Ownership Scoping:** Every query filters by `req.user._id`. Missing or unauthorized IDs return `404` so resource existence is never leaked across accounts.
6. **Cascading Cleanup:** Deleting an application automatically removes its linked `Interview` documents so dashboard statistics and interview lists never hold orphan records.
7. **Isolated Test Database:** Integration tests spin up an ephemeral `mongodb-memory-server` instance, so running `npm test` never modifies real development or Atlas data.
