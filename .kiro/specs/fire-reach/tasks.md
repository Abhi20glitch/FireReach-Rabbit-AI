# Implementation Plan: FireReach

## Overview

Implement FireReach as a monorepo with a `backend/` Node.js/Express API server and a `frontend/` React+Vite SPA. Tasks are ordered to build foundational infrastructure first, then each service layer, then the frontend, and finally wire everything together.

## Tasks

- [x] 1. Initialize monorepo project structure
  - Create `backend/` and `frontend/` directories with their respective `package.json` files
  - Set up `backend/` with TypeScript, Express, `better-sqlite3`, `bcrypt`, `jsonwebtoken`, `nodemailer`, and `uuid` dependencies
  - Set up `frontend/` with Vite + React + TypeScript, `react-router-dom`, `framer-motion`, `@react-three/fiber`, `three`, and `axios`
  - Create `backend/src/db.ts` to initialize the SQLite database and run schema migrations (users, credits, runs, payment_sessions tables)
  - Create `.env.example` files for both `backend/` and `frontend/` documenting all required environment variables
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ] 2. Implement Auth_Service and authentication routes
  - [x] 2.1 Create `backend/src/services/authService.ts` implementing `signup`, `login`, `getProfile`, and `verifyToken`
    - Hash passwords with `bcrypt` (never store plaintext)
    - Sign JWTs using `JWT_SECRET` env var
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 2.1, 2.2, 2.6_
  - [x] 2.2 Create `backend/src/middleware/auth.ts` JWT verification middleware
    - Attach `userId` to `req` on success; return HTTP 401 on invalid/missing token
    - _Requirements: 2.1, 2.2_
  - [x] 2.3 Create `backend/src/routes/auth.ts` with `POST /api/auth/signup`, `POST /api/auth/login`, and `GET /api/auth/me`
    - Return HTTP 409 on duplicate email, HTTP 422 on validation failure
    - _Requirements: 1.1, 1.3, 1.4, 2.1, 2.2, 2.6_
  - [ ] 2.4 Write unit tests for Auth_Service
    - Test signup success, duplicate email (409), malformed input (422), login success, and invalid credentials (401)
    - _Requirements: 1.1, 1.3, 1.4, 2.1, 2.2_

- [ ] 3. Implement Credit_Service and credit routes
  - [x] 3.1 Create `backend/src/services/creditService.ts` implementing `getBalance`, `deductCredits`, `addCredits`, and `initializeCredits`
    - `deductCredits` must throw if balance is insufficient
    - `initializeCredits` assigns 20 credits on new user creation (called from `authService.signup`)
    - _Requirements: 1.2, 4.4, 4.5, 9.1_
  - [ ] 3.2 Create `backend/src/routes/credits.ts` with `GET /api/credits`
    - Protected by JWT middleware; returns current balance
    - _Requirements: 9.1_
  - [ ] 3.3 Write unit tests for Credit_Service
    - Test initialization (20 credits), deduction success, insufficient balance error, and `addCredits`
    - _Requirements: 1.2, 4.4, 4.5, 9.1_

- [ ] 4. Implement History_Service and history routes
  - [ ] 4.1 Create `backend/src/services/historyService.ts` implementing `saveRun`, `getRuns`, and `markEmailSent`
    - `getRuns` returns records in reverse chronological order
    - _Requirements: 8.1, 8.2, 8.5_
  - [ ] 4.2 Create `backend/src/routes/history.ts` with `GET /api/history` and `POST /api/history`
    - Both routes protected by JWT middleware
    - _Requirements: 8.1, 8.5_
  - [ ] 4.3 Write unit tests for History_Service
    - Test `saveRun`, `getRuns` ordering, and `markEmailSent`
    - _Requirements: 8.1, 8.2, 8.5_

- [ ] 5. Implement Payment_Service and payment routes
  - [ ] 5.1 Create `backend/src/services/paymentService.ts` implementing `createSession`, `submitOTP`, and `getStatus`
    - Generate a random 6-digit OTP; store with expiry; log to console when `DEMO_OTP_DEBUG=true`
    - `submitOTP` validates OTP and calls `creditService.addCredits` on success
    - Return HTTP 400 on invalid/expired OTP
    - _Requirements: 9.4, 9.5, 9.6, 9.7, 9.8_
  - [ ] 5.2 Create `backend/src/routes/payments.ts` with `POST /api/payments/demo/create`, `POST /api/payments/demo/:id/submit`, and `GET /api/payments/demo/:id/status`
    - _Requirements: 9.4, 9.5, 9.7_
  - [ ] 5.3 Write unit tests for Payment_Service
    - Test session creation, valid OTP submission, invalid OTP (400), expired OTP (400), and status retrieval
    - _Requirements: 9.4, 9.5, 9.6, 9.7_

- [ ] 6. Implement Email_Service
  - [ ] 6.1 Create `backend/src/services/emailService.ts` implementing `sendEmail`
    - Use `nodemailer` with Gmail SMTP; read `SENDER_EMAIL` and `SENDER_EMAIL_APP_PASSWORD` from env
    - Return HTTP 500 with descriptive message on send failure
    - _Requirements: 7.6, 7.7, 11.3_
  - [ ] 6.2 Write unit tests for Email_Service
    - Test successful send and SMTP failure handling
    - _Requirements: 7.6, 7.7_

- [ ] 7. Implement Pipeline_Service — stages 1–3 (Discovery and Signals)
  - [ ] 7.1 Create `backend/src/services/pipelineService.ts` with the streaming scaffold
    - Implement `runStreaming` that writes NDJSON events via `res.write()` and closes with `res.end()`
    - Emit `{ type: 'step', stage, stageName, status: 'in-progress' }` at stage start and `{ status: 'completed' }` on success
    - Emit `{ status: 'error', message }` on stage failure
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [ ] 7.2 Implement Stage 1 — Company Discovery
    - Query Serper API / SerpAPI using `SERPER_API_KEY` / `SERP_API_KEY` env vars with ICP fields
    - Return array of `Company` objects (without scores/ranks yet)
    - _Requirements: 6.1, 11.2_
  - [ ] 7.3 Implement Stage 2 — Signal Harvesting
    - For each discovered company, retrieve hiring, funding, and news signals via Serper/SerpAPI
    - Populate `company.signals` array
    - _Requirements: 6.2_
  - [ ] 7.4 Implement Stage 3 — Signal Verification
    - Cross-verify each signal for accuracy and recency using internal logic
    - Set `signal.verified` flag accordingly
    - _Requirements: 6.3_

- [ ] 8. Implement Pipeline_Service — stages 4–5 (Scoring and Ranking)
  - [ ] 8.1 Implement Stage 4 — ICP Scoring
    - Call OpenAI Chat Completions API (`OPENAI_API_KEY`, `OPENAI_MODEL` defaulting to `gpt-4o-mini`) to score each company 0–100
    - Populate `company.icpScore`
    - _Requirements: 6.4, 11.1_
  - [ ] 8.2 Implement Stage 5 — Ranking
    - Normalize ICP scores and sort companies in descending order; populate `company.rank`
    - In Auto Mode: set `selectedCompany` to the top-ranked company
    - In Manual Mode: emit ranked list in the `result` data and pause for `/select-company`
    - _Requirements: 6.5, 6.6, 6.7_
  - [ ] 8.3 Create `backend/src/routes/run.ts` with `POST /run-agent` (streaming + sync) and `POST /select-company`
    - Deduct credits atomically before pipeline execution begins
    - `?stream=true` calls `pipelineService.runStreaming`; `?stream=false` calls `pipelineService.runSync`
    - `POST /select-company` triggers stages 6–7 for the chosen company
    - _Requirements: 4.4, 5.1, 5.6, 6.7_

- [ ] 9. Implement Pipeline_Service — stages 6–7 (Contact and Outreach)
  - [ ] 9.1 Implement Stage 6 — Contact Discovery
    - Query Serper/SerpAPI to find a decision-maker contact (name, title, email) at the selected company
    - _Requirements: 6.8_
  - [ ] 9.2 Implement Stage 7 — Outreach Generation
    - Call OpenAI Chat Completions API to generate a personalized email draft referencing verified signals and contact details
    - _Requirements: 6.9, 6.10_
  - [ ] 9.3 Emit final `{ type: 'result', data: PipelineResult }` event and persist run record via History_Service
    - Ensure `PipelineResult` conforms to the defined shape: `companies`, `rankings`, `selectedCompany`, `contact`, `emailDraft`
    - _Requirements: 5.5, 6.11, 8.5_
  - [ ] 9.4 Implement `POST /send-email` route
    - Call `emailService.sendEmail`; on success call `historyService.markEmailSent`
    - _Requirements: 7.5, 7.6, 7.7, 7.8_

- [ ] 10. Checkpoint — Backend integration
  - Ensure all backend routes are registered in `backend/src/index.ts` with correct middleware
  - Verify JWT middleware protects all authenticated routes
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Scaffold frontend application
  - [ ] 11.1 Configure React Router in `frontend/src/main.tsx` with all required routes
    - Routes: `/`, `/login`, `/signup`, `/dashboard`, `/run`, `/run/active`, `/run/results`, `/history`, `/credits`
    - Implement `ProtectedRoute` wrapper that redirects to `/login` when JWT is absent or expired
    - _Requirements: 10.7, 10.8, 2.3, 2.4, 2.5_
  - [ ] 11.2 Create `frontend/src/lib/api.ts` Axios instance
    - Attach `Authorization: Bearer <token>` header from localStorage on every request
    - Intercept 401 responses and redirect to `/login`
    - _Requirements: 2.3, 2.4, 2.5_
  - [ ] 11.3 Apply global dark theme in `frontend/src/index.css`
    - Base background `#0a0a0a`, accent colors `#ff4e00` / `#ff8c42`
    - Import Barlow Condensed (or Bebas Neue) for headings and a clean sans-serif for body
    - _Requirements: 10.1, 10.2, 3.4_

- [ ] 12. Implement auth pages
  - [ ] 12.1 Create `LoginPage` at `/login`
    - POST to `/api/auth/login`; store JWT in localStorage on success; redirect to `/dashboard`
    - Display toast on HTTP 401
    - _Requirements: 2.1, 2.2, 2.3, 10.6_
  - [ ] 12.2 Create `SignupPage` at `/signup`
    - POST to `/api/auth/signup`; store JWT; redirect to `/dashboard`
    - Display toast on HTTP 409 / 422
    - _Requirements: 1.1, 1.3, 1.4, 10.6_

- [ ] 13. Implement Dashboard page
  - Create `DashboardPage` at `/dashboard`
  - Fetch credit balance from `GET /api/credits` and display in top-right area
  - Fetch recent runs from `GET /api/history` and render run list
  - Render "New Run" button navigating to `/run`
  - Apply glassmorphism card style with border glow on hover
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 10.4_

- [ ] 14. Implement Run Configuration page
  - Create `RunConfigPage` at `/run`
  - Render ICP form fields: description, industry, location, company size
  - Render mode selector (Manual 5 credits / Auto 10 credits)
  - Show credit deduction confirmation dialog before submission
  - On insufficient credits, display error toast and redirect to `/credits`
  - On confirmation, POST to `/run-agent?stream=true` and navigate to `/run/active`
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [ ] 15. Implement Agent Runtime Panel
  - [ ] 15.1 Create `AgentRuntimePanel` at `/run/active` with 7-step vertical timeline (left side)
    - Each step shows icon, label, and one of four statuses: pending, in-progress, completed, error
    - Use Framer Motion to stagger reveal of step items
    - Display live status message below timeline from most recent stream event
    - _Requirements: 5.7, 5.8, 5.9, 10.3_
  - [ ] 15.2 Implement NDJSON stream client in `frontend/src/lib/stream.ts`
    - Use `fetch` + `ReadableStream` reader to consume NDJSON; dispatch parsed events to update timeline state
    - _Requirements: 5.1, 5.8_
  - [ ] 15.3 Create Three.js visualization panel (right side of `/run/active`)
    - Use `@react-three/fiber`; render animated floating nodes (one per stage), glowing particle field, and connection lines
    - Illuminate connections and trigger pulse animation on stage completion
    - _Requirements: 5.10_

- [ ] 16. Implement Results page
  - Create `ResultsPage` at `/run/results`
  - In Auto Mode: display top-ranked company card with ICP score, signals, contact info, and editable email draft textarea
  - In Manual Mode: display ranked company card list; on selection POST to `/select-company`, then show contact and email draft
  - Render "Send Email" button that POSTs to `/send-email`; show success or error toast
  - Apply glassmorphism card style and fire-glow CTA button
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.7, 10.4, 10.5, 10.6_

- [ ] 17. Implement History page
  - Create `HistoryPage` at `/history`
  - Fetch runs from `GET /api/history` and render table with columns: date, ICP query, top company, score, status
  - Clicking a row expands it to show full result data and email sent status
  - _Requirements: 8.1, 8.3, 8.4_

- [ ] 18. Implement Credits page and demo checkout flow
  - Create `CreditsPage` at `/credits`
  - Display current credit balance and "Buy Credits" button
  - Demo checkout: collect phone number → POST `/api/payments/demo/create` → collect OTP → POST `/api/payments/demo/:id/submit`
  - Poll `GET /api/payments/demo/:id/status` to confirm completion; update displayed balance on success
  - Display toast on HTTP 400 (invalid/expired OTP)
  - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 10.6_

- [ ] 19. Implement Landing page
  - Create `LandingPage` at `/`
  - Marketing content with CTA buttons navigating to `/signup` and `/login`
  - Apply dark theme, fire accent colors, and Framer Motion page transition
  - _Requirements: 10.1, 10.2, 10.3_

- [ ] 20. Final checkpoint — Full integration
  - Wire all frontend pages into the router and verify `ProtectedRoute` guards are applied correctly
  - Confirm JWT is attached to all authenticated API calls and 401 redirects work
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints (tasks 10 and 20) ensure incremental validation before moving to the next layer
- The backend is built first (tasks 1–10) so the frontend (tasks 11–20) can integrate against real endpoints
