# Design Document: FireReach

## Overview

FireReach is a full-stack AI-powered outbound sales engine built as a single-page React application backed by a Node.js/Express API server. Users define an Ideal Customer Profile (ICP), and a 7-stage AI agent pipeline discovers companies, harvests buying signals, scores ICP fit, ranks opportunities, finds decision-maker contacts, and generates personalized outreach emails.

The system is designed around two core concerns:

1. **Real-time streaming** — the pipeline emits NDJSON progress events over HTTP so the frontend can render live stage-by-stage updates without polling.
2. **Credit-gated execution** — credits are deducted atomically before pipeline execution begins, preventing partial-run abuse.

### Key Design Decisions

- **Monorepo structure** with a `backend/` Express server and `frontend/` React+Vite app, sharing no runtime code but co-located for development convenience.
- **NDJSON over HTTP** (not WebSockets or SSE) for streaming, as required by the spec. The server writes newline-delimited JSON chunks via `res.write()` and closes with `res.end()`.
- **SQLite via better-sqlite3** for persistence — appropriate for a demo/MVP scale, zero-config, and avoids external database dependencies.
- **Stateless JWT auth** — no server-side session store; the JWT carries the user ID and is verified on every protected request.
- **Service layer pattern** — each domain (Auth, Credit, Pipeline, History, Payment, Email) is encapsulated in its own service module, keeping route handlers thin.

---

## Architecture

```mermaid
graph TD
    subgraph Frontend ["Frontend (React + Vite)"]
        Router["React Router"]
        Pages["Pages: /, /login, /signup, /dashboard, /run, /run/active, /run/results, /history, /credits"]
        StreamClient["NDJSON Stream Client"]
        ThreeViz["Three.js Visualization Panel"]
    end

    subgraph Backend ["Backend (Node.js + Express)"]
        AuthRoutes["/api/auth/*"]
        RunRoutes["/run-agent, /select-company, /send-email"]
        CreditRoutes["/api/credits"]
        HistoryRoutes["/api/history"]
        PaymentRoutes["/api/payments/demo/*"]

        AuthService["Auth_Service"]
        PipelineService["Pipeline_Service"]
        CreditService["Credit_Service"]
        HistoryService["History_Service"]
        PaymentService["Payment_Service"]
        EmailService["Email_Service"]

        JWTMiddleware["JWT Auth Middleware"]
        DB["SQLite (better-sqlite3)"]
    end

    subgraph External ["External APIs"]
        OpenAI["OpenAI Chat Completions"]
        Serper["Serper / SerpAPI"]
        SMTP["Gmail SMTP"]
    end

    Router --> Pages
    Pages --> StreamClient
    StreamClient -->|"POST /run-agent?stream=true"| RunRoutes
    Pages -->|"REST calls"| AuthRoutes
    Pages -->|"REST calls"| CreditRoutes
    Pages -->|"REST calls"| HistoryRoutes
    Pages -->|"REST calls"| PaymentRoutes

    AuthRoutes --> JWTMiddleware --> AuthService
    RunRoutes --> JWTMiddleware --> PipelineService
    CreditRoutes --> JWTMiddleware --> CreditService
    HistoryRoutes --> JWTMiddleware --> HistoryService
    PaymentRoutes --> JWTMiddleware --> PaymentService

    PipelineService --> OpenAI
    PipelineService --> Serper
    PipelineService --> EmailService
    EmailService --> SMTP

    AuthService --> DB
    CreditService --> DB
    HistoryService --> DB
    PaymentService --> DB
```

### Request Flow: Pipeline Execution

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    participant DB as SQLite
    participant AI as OpenAI
    participant Search as Serper/SerpAPI

    FE->>BE: POST /run-agent?stream=true {icp, mode}
    BE->>DB: Deduct credits (atomic)
    BE-->>FE: HTTP 200, Content-Type: application/x-ndjson
    loop Each of 7 stages
        BE-->>FE: {"type":"step","stage":N,"status":"in-progress"}
        BE->>Search: Query companies / signals (stages 1-3)
        BE->>AI: Score / generate (stages 4, 7)
        BE-->>FE: {"type":"step","stage":N,"status":"completed","data":{...}}
    end
    BE-->>FE: {"type":"result","data":{companies,rankings,selected_company,contact,email_draft}}
    BE->>DB: Persist run record
```

---

## Components and Interfaces

### Backend Service Interfaces

#### Auth_Service

```typescript
interface AuthService {
  signup(email: string, password: string): Promise<{ token: string; user: User }>;
  login(email: string, password: string): Promise<{ token: string; user: User }>;
  getProfile(userId: string): Promise<User>;
  verifyToken(token: string): { userId: string };
}
```

#### Credit_Service

```typescript
interface CreditService {
  getBalance(userId: string): Promise<number>;
  deductCredits(userId: string, amount: number): Promise<void>; // throws if insufficient
  addCredits(userId: string, amount: number): Promise<void>;
  initializeCredits(userId: string): Promise<void>; // assigns 20 on signup
}
```

#### Pipeline_Service

```typescript
interface PipelineService {
  runStreaming(params: RunParams, res: Response): Promise<void>;
  runSync(params: RunParams): Promise<PipelineResult>;
  selectCompany(runId: string, companyId: string): Promise<{ contact: Contact; emailDraft: string }>;
}

interface RunParams {
  userId: string;
  icp: ICPInput;
  mode: 'manual' | 'auto';
}
```

#### History_Service

```typescript
interface HistoryService {
  saveRun(run: RunRecord): Promise<string>; // returns runId
  getRuns(userId: string): Promise<RunRecord[]>;
  markEmailSent(runId: string): Promise<void>;
}
```

#### Payment_Service

```typescript
interface PaymentService {
  createSession(userId: string, phone: string, creditPackage: CreditPackage): Promise<{ sessionId: string }>;
  submitOTP(sessionId: string, otp: string): Promise<void>;
  getStatus(sessionId: string): Promise<PaymentSession>;
}
```

#### Email_Service

```typescript
interface EmailService {
  sendEmail(to: string, subject: string, body: string): Promise<void>;
}
```

### Frontend Components

| Component | Route | Responsibility |
|---|---|---|
| `LandingPage` | `/` | Marketing landing, CTA to signup/login |
| `LoginPage` | `/login` | Email/password login form |
| `SignupPage` | `/signup` | Registration form |
| `DashboardPage` | `/dashboard` | Credit balance, recent runs, New Run button |
| `RunConfigPage` | `/run` | ICP form, mode selector, credit confirmation dialog |
| `AgentRuntimePanel` | `/run/active` | 7-step timeline + Three.js visualization |
| `ResultsPage` | `/run/results` | Company cards, contact info, editable email draft |
| `HistoryPage` | `/history` | Paginated run history table with expandable rows |
| `CreditsPage` | `/credits` | Balance display, demo checkout flow |
| `ProtectedRoute` | wrapper | Redirects unauthenticated users to `/login` |

#### NDJSON Stream Client

The frontend uses the `fetch` API with a `ReadableStream` reader to consume the NDJSON stream:

```typescript
// Pseudocode
const response = await fetch('/run-agent?stream=true', { method: 'POST', body, headers });
const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = '';
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split('\n');
  buffer = lines.pop(); // keep incomplete line
  for (const line of lines) {
    if (line.trim()) dispatch(parseEvent(JSON.parse(line)));
  }
}
```

#### Three.js Visualization Panel

Uses `@react-three/fiber` (React Three Fiber) to integrate Three.js declaratively. The panel renders:
- Animated floating nodes (one per pipeline stage)
- Glowing particle field using `THREE.Points` with a custom shader
- Connection lines between nodes that illuminate as stages complete
- Stage completion triggers a pulse animation on the corresponding node

---

## Data Models

### Database Schema (SQLite)

```sql
-- Users
CREATE TABLE users (
  id         TEXT PRIMARY KEY,  -- UUID
  email      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL   -- Unix timestamp
);

-- Credits
CREATE TABLE credits (
  user_id    TEXT PRIMARY KEY REFERENCES users(id),
  balance    INTEGER NOT NULL DEFAULT 0
);

-- Runs
CREATE TABLE runs (
  id              TEXT PRIMARY KEY,  -- UUID
  user_id         TEXT NOT NULL REFERENCES users(id),
  created_at      INTEGER NOT NULL,
  icp_query       TEXT NOT NULL,     -- JSON-serialized ICPInput
  mode            TEXT NOT NULL,     -- 'manual' | 'auto'
  result          TEXT,              -- JSON-serialized PipelineResult (nullable until complete)
  email_sent      INTEGER NOT NULL DEFAULT 0,  -- boolean (0/1)
  status          TEXT NOT NULL DEFAULT 'pending'  -- 'pending' | 'completed' | 'error'
);

-- Payment Sessions
CREATE TABLE payment_sessions (
  id          TEXT PRIMARY KEY,  -- UUID
  user_id     TEXT NOT NULL REFERENCES users(id),
  otp         TEXT NOT NULL,
  credits     INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',  -- 'pending' | 'completed' | 'expired'
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
```

### TypeScript Types

```typescript
interface User {
  id: string;
  email: string;
  createdAt: number;
}

interface ICPInput {
  description: string;
  industry: string;
  location: string;
  companySize: string;
}

interface Company {
  id: string;
  name: string;
  domain: string;
  industry: string;
  location: string;
  signals: Signal[];
  icpScore: number;  // 0-100, populated after Step 4
  rank: number;      // populated after Step 5
}

interface Signal {
  type: 'funding' | 'hiring' | 'news';
  description: string;
  date: string;
  verified: boolean;
}

interface Contact {
  name: string;
  title: string;
  email: string;
}

interface PipelineResult {
  companies: Company[];
  rankings: { companyId: string; score: number; rank: number }[];
  selectedCompany: Company | null;  // null in manual mode until user selects
  contact: Contact | null;
  emailDraft: string | null;
}

interface RunRecord {
  id: string;
  userId: string;
  createdAt: number;
  icpQuery: ICPInput;
  mode: 'manual' | 'auto';
  result: PipelineResult | null;
  emailSent: boolean;
  status: 'pending' | 'completed' | 'error';
}

// NDJSON stream event shapes
type StreamEvent =
  | { type: 'step'; stage: number; stageName: string; status: 'in-progress' | 'completed' | 'error'; message?: string; data?: unknown }
  | { type: 'result'; data: PipelineResult };

interface PaymentSession {
  id: string;
  userId: string;
  credits: number;
  status: 'pending' | 'completed' | 'expired';
  createdAt: number;
  expiresAt: number;
}

interface CreditPackage {
  credits: number;
  price: number;  // display only in demo
}
```

### Pipeline Stage Definitions

| Stage | Name | Description | External Call |
|---|---|---|---|
| 1 | Company Discovery | Search for companies matching ICP | Serper / SerpAPI |
| 2 | Signal Harvesting | Retrieve hiring, funding, news signals | Serper / SerpAPI |
| 3 | Signal Verification | Cross-verify signal accuracy and recency | Internal logic |
| 4 | ICP Scoring | Score each company 0–100 | OpenAI Chat Completions |
| 5 | Ranking | Normalize and rank companies | Internal logic |
| 6 | Contact Discovery | Find decision-maker contact | Serper / SerpAPI |
| 7 | Outreach Generation | Generate personalized email draft | OpenAI Chat Completions |

---

