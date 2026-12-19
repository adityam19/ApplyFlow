# Code0 AI Development Tool — Honest Usage & Provider Audit Log

> **Integrity notice:** The Frigga Cloud Labs assessment explicitly requires genuine usage of the **Code0 VS Code Extension** (`frigga.code0`, https://marketplace.visualstudio.com/items?itemName=frigga.code0) and documentation of **3–5 specific development activities**. **Zero Code0 AI responses are fabricated or claimed here.** All five activities below remain honestly marked **`PENDING`** until actually completed with a live authorized provider inside VS Code.

---

## 1. Compatibility & Provider Audit (Verified 19 December 2026)

| Check | Result |
| :--- | :--- |
| Primary IDE | Google Antigravity `2.42.0` |
| Visual Studio Code | Installed — `1.151.1` (`arm64`) |
| Code0 Extension (`frigga.code0`) | Installed in VS Code as `frigga.code0@2.3.5` (`CodeZero AI IDE`, requires `vscode: ^1.90.0`) |
| Supported AI chat providers (from extension `readme.md` & `package.json`) | **Option 1:** OpenRouter (`openrouter.ai`) free models (paid models disabled by default unless `code0.openrouter.showPaidModels` is enabled — **do not enable/purchase credits without approval**). **Option 2:** Local coding agent CLIs: `claude` (Claude Code), `codex` (OpenAI Codex), `copilot` (GitHub Copilot CLI), `cursor-agent` (Cursor). |
| Local CLI agents present on this Mac | None found (`claude`, `codex`, `copilot`, `cursor-agent`, and `ollama` are all absent). |
| OpenRouter status | Free-model daily quota reported exhausted on 19 Dec 2026 (`17:01 UTC` / `22:31 IST`). Free-tier daily quotas typically reset at `00:00 UTC` (`05:30 IST` on 20 Dec 2026), leaving ~19 hours before the `21 Dec 2026, 00:50 IST` deadline. |
| Alternative non-LLM CodeZero tools | Once Git is initialized and committed, CodeZero's local repository indexing, **Git Tree**, **Code Graph**, and **Functions** tracer run locally without consuming OpenRouter quota. |
| Can Antigravity drive CodeZero directly? | **No.** CodeZero is an interactive VS Code GUI webview extension requiring direct sign-in and interaction inside VS Code. |

### Available Paths to Complete Genuine Code0 Activities (No Unauthorized Spend)
1. **Wait for OpenRouter free-tier daily quota reset** and run the 5 prompts below in **VS Code → CodeZero Chat** using **Auto (free)**.
2. **Use an existing authorized CLI** (only if you already have a subscription/key for Claude Code, Codex, GitHub Copilot CLI, or Cursor CLI) and select it in CodeZero's chat header provider menu.
3. **Inspect the repo immediately with CodeZero's local non-LLM tools** (`Git Tree`, `Code Graph`, `Functions`) right after opening the Git-initialized folder in VS Code.

---

## 2. Five Prepared Code0 Activities (Record Genuine Outputs Only)

### Activity 1 — Architecture Understanding
- **Status:** `PENDING`
- **Target files:** `server/src/app.js`, `server/src/routes/applicationRoutes.js`, `server/src/controllers/applicationController.js`
- **Suggested prompt:**
  > Trace the complete request lifecycle for `GET /api/applications` and `POST /api/applications`. Explain where authentication, Zod validation, safe regex search, pagination, CORS, and centralized error handling execute, and flag any edge cases.
- **Actual Code0 response / suggestion:** `[PENDING — paste summary after running in VS Code]`
- **Files inspected or modified:** `[PENDING]`
- **Independent verification performed:** `[PENDING — e.g., confirm middleware order, run npm --prefix server test]`
- **Final outcome:** `[PENDING]`

---

### Activity 2 — Express API Review
- **Status:** `PENDING`
- **Target files:** `server/src/controllers/applicationController.js`, `server/src/controllers/interviewController.js`, `server/src/controllers/dashboardController.js`
- **Suggested prompt:**
  > Review the Express controllers for REST status-code accuracy, consistent response envelopes, ownership scoping (`req.user._id`), error handling, and edge cases (e.g., scheduling interviews on `Rejected` applications, reversed date ranges, or deleting applications with linked interviews).
- **Actual Code0 response / suggestion:** `[PENDING]`
- **Files inspected or modified:** `[PENDING]`
- **Independent verification performed:** `[PENDING — e.g., reproduce/verify finding with Supertest]`
- **Final outcome:** `[PENDING]`

---

### Activity 3 — MongoDB Model & Validation Review
- **Status:** `PENDING`
- **Target files:** `server/src/models/User.js`, `server/src/models/Application.js`, `server/src/models/Interview.js`, `server/src/validators/applicationValidators.js`, `server/src/validators/interviewValidators.js`
- **Suggested prompt:**
  > Audit the Mongoose schemas, compound indexes, and Zod validators for consistency, missing constraints, UTC date-handling edge cases, URL injection (`javascript:`), and query-filter safety.
- **Actual Code0 response / suggestion:** `[PENDING]`
- **Files inspected or modified:** `[PENDING]`
- **Independent verification performed:** `[PENDING — e.g., test invalid payloads & inspect index definitions]`
- **Final outcome:** `[PENDING]`

---

### Activity 4 — React Component Debugging / Review
- **Status:** `PENDING`
- **Target files:** `client/src/components/ApplicationModal.jsx`, `client/src/pages/ApplicationsPage.jsx`, `client/src/pages/DashboardPage.jsx`
- **Suggested prompt:**
  > Review `ApplicationModal.jsx` and `ApplicationsPage.jsx` for accessibility (labels, focus, Escape close), state bugs when editing and clearing optional fields, loading/empty/error states, and opportunities to simplify without losing readability.
- **Actual Code0 response / suggestion:** `[PENDING]`
- **Files inspected or modified:** `[PENDING]`
- **Independent verification performed:** `[PENDING — e.g., manual UI check, npm --prefix client test, npm run build]`
- **Final outcome:** `[PENDING]`

---

### Activity 5 — Backend & Frontend Testing Review
- **Status:** `PENDING`
- **Target files:** `server/tests/api.test.js`, `client/src/__tests__/ApplicationModal.test.jsx`, `client/src/__tests__/Pages.test.jsx`
- **Suggested prompt:**
  > Identify the top 3 untested edge cases across the backend integration tests and frontend component tests (such as invalid JWT expiry, interview update/delete routes, pagination beyond total pages, or form server-error mapping) and suggest minimal, meaningful Vitest tests.
- **Actual Code0 response / suggestion:** `[PENDING]`
- **Files inspected or modified:** `[PENDING]`
- **Independent verification performed:** `[PENDING — e.g., inspect assertions, run npm test]`
- **Final outcome:** `[PENDING]`

---

## 3. Opening This Repository in VS Code with CodeZero

```bash
"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" "<path-to>/Apply-Flow"
```

1. Open the **CodeZero** Activity Bar panel and sign in (`CodeZero: Sign In`).
2. Add the repository with **+** (`Code Zero: Add a Repository to Your Team's Graph`) to enable **Git Tree**, **Code Graph**, and **Functions**.
3. Run 3–5 activities above once an authorized free/existing provider is available.
4. Update this file **and** Sections 8–9 of `README.md` solely with real completed records before submitting.
