# Requirements Document

## Introduction

FireReach is a full-stack AI-powered outbound sales engine (AntigravityApp) that automates the entire outbound sales workflow. Users define an Ideal Customer Profile (ICP), and a 7-stage AI agent pipeline discovers target companies, harvests and verifies buying signals, scores ICP fit, ranks opportunities, finds decision-maker contacts, and generates personalized outreach emails. The system supports two run modes — Manual (user selects company) and Auto (system selects top company) — with a credit-based usage model and real-time streaming progress visualization.

---

## Glossary

- **FireReach**: The full application — an AI-powered outbound sales engine.
- **ICP**: Ideal Customer Profile — a description of the target company type provided by the user.
- **Pipeline**: The 7-stage sequential AI agent workflow that processes an ICP into outreach.
- **Run**: A single execution of the Pipeline for a given ICP input.
- **Auto Mode**: A run mode where the Pipeline automatically selects the top-ranked company and sends or drafts the outreach email. Costs 10 credits.
- **Manual Mode**: A run mode where the user selects a company from the ranked list before outreach is generated. Costs 5 credits.
- **Credit**: A unit of usage currency. Each run consumes credits before execution begins.
- **Agent**: One stage of the Pipeline responsible for a specific task (discovery, scoring, etc.).
- **Signal**: A buying indicator for a company (e.g., recent funding, hiring activity, news).
- **ICP Score**: A numeric score (0–100) representing how well a company matches the user's ICP.
- **Contact**: A decision-maker at the selected company (name, title, email).
- **Email Draft**: An AI-generated personalized outreach email targeting the discovered Contact.
- **JWT**: JSON Web Token used for stateless authentication.
- **NDJSON**: Newline-Delimited JSON — the streaming format used for real-time Pipeline progress events.
- **OTP**: One-Time Password used in the demo payment checkout flow.
- **Auth_Service**: The backend component handling user registration, login, and token validation.
- **Pipeline_Service**: The backend component orchestrating the 7-stage agent workflow.
- **Credit_Service**: The backend component managing credit balances and deductions.
- **Payment_Service**: The backend component handling the OTP-based demo checkout flow.
- **History_Service**: The backend component storing and retrieving past run records.
- **Email_Service**: The backend component responsible for sending outreach emails via SMTP.
- **Frontend**: The React + Vite single-page application served to the user.
- **Stream**: A server-sent NDJSON response delivering real-time Pipeline progress events to the Frontend.

---

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to register with an email and password, so that I can access FireReach and receive starting credits.

#### Acceptance Criteria

1. WHEN a POST request is made to `/api/auth/signup` with a valid email and password, THE Auth_Service SHALL create a new user account and return a JWT.
2. WHEN a new user account is created, THE Credit_Service SHALL assign 20 credits to that account.
3. IF a POST request is made to `/api/auth/signup` with an email that already exists, THEN THE Auth_Service SHALL return an HTTP 409 error with a descriptive message.
4. IF a POST request is made to `/api/auth/signup` with a missing or malformed email or password, THEN THE Auth_Service SHALL return an HTTP 422 error with field-level validation details.
5. THE Auth_Service SHALL store passwords as cryptographic hashes and SHALL NOT store plaintext passwords.

---

### Requirement 2: User Authentication

**User Story:** As a registered user, I want to log in with my email and password, so that I can access my account and run the Pipeline.

#### Acceptance Criteria

1. WHEN a POST request is made to `/api/auth/login` with valid credentials, THE Auth_Service SHALL return a signed JWT containing the user's identity.
2. IF a POST request is made to `/api/auth/login` with invalid credentials, THEN THE Auth_Service SHALL return an HTTP 401 error.
3. THE Frontend SHALL store the JWT in localStorage upon successful login.
4. WHEN the Frontend makes any authenticated API request, THE Frontend SHALL attach the JWT as an `Authorization: Bearer <token>` header.
5. WHEN the Frontend detects a missing or expired JWT, THE Frontend SHALL redirect the user to `/login`.
6. WHEN a GET request is made to `/api/auth/me` with a valid JWT, THE Auth_Service SHALL return the authenticated user's profile data.

---

### Requirement 3: Dashboard

**User Story:** As an authenticated user, I want to view my dashboard, so that I can see my credit balance, start a new run, and review recent run history.

#### Acceptance Criteria

1. WHEN an authenticated user navigates to `/dashboard`, THE Frontend SHALL display the user's current credit balance in the top-right area of the page.
2. THE Frontend SHALL display a "New Run" button on the dashboard that navigates the user to `/run`.
3. WHEN an authenticated user navigates to `/dashboard`, THE Frontend SHALL fetch and display a list of the user's recent Runs from the History_Service.
4. THE Frontend SHALL render the dashboard using a dark UI theme with deep matte black (`#0a0a0a`) background and orange-red fire accent colors (`#ff4e00`, `#ff8c42`).

---

### Requirement 4: Run Configuration

**User Story:** As an authenticated user, I want to configure a new run with my ICP details and choose a run mode, so that the Pipeline targets the right companies.

#### Acceptance Criteria

1. WHEN an authenticated user navigates to `/run`, THE Frontend SHALL display an input form with fields for ICP description, industry, location, and company size.
2. THE Frontend SHALL display a mode selector allowing the user to choose between Manual Mode (5 credits) and Auto Mode (10 credits).
3. WHEN the user submits the run form, THE Frontend SHALL display a credit deduction confirmation dialog showing the credit cost before starting the Run.
4. WHEN the user confirms the credit deduction, THE Credit_Service SHALL deduct the applicable credits from the user's balance before the Pipeline begins execution.
5. IF the user's credit balance is insufficient for the selected mode, THEN THE Frontend SHALL display an error notification and redirect the user to `/credits`.
6. WHEN credits are successfully deducted, THE Frontend SHALL navigate the user to the Agent Runtime Panel at `/run/active`.

---

### Requirement 5: Pipeline Execution and Streaming

**User Story:** As an authenticated user, I want to watch the 7-stage Pipeline execute in real time, so that I can track progress and understand what the AI agents are doing.

#### Acceptance Criteria

1. WHEN a POST request is made to `/run-agent?stream=true`, THE Pipeline_Service SHALL execute the 7-stage Pipeline and return a Stream of NDJSON events.
2. THE Pipeline_Service SHALL emit a `step` event with `status: "in-progress"` at the start of each Agent stage.
3. THE Pipeline_Service SHALL emit a `step` event with `status: "completed"` upon successful completion of each Agent stage.
4. IF an Agent stage fails, THEN THE Pipeline_Service SHALL emit a `step` event with `status: "error"` and a descriptive message.
5. WHEN all Agent stages complete successfully, THE Pipeline_Service SHALL emit a `result` event containing the full result data object.
6. WHEN a POST request is made to `/run-agent?stream=false`, THE Pipeline_Service SHALL execute the Pipeline and return the full result as a single JSON response (non-streaming fallback).
7. THE Frontend SHALL render a vertical 7-step timeline on the left side of `/run/active`, displaying each Agent stage with an icon, label, and one of four statuses: pending, in-progress, completed, or error.
8. WHEN a `step` event is received, THE Frontend SHALL update the corresponding Agent stage status in the timeline without a full page reload.
9. THE Frontend SHALL display a live status message below the timeline reflecting the most recent Stream event message.
10. THE Frontend SHALL render a Three.js 3D visualization panel on the right side of `/run/active` with animated nodes, glowing particles, and connections representing Pipeline activity.

---

### Requirement 6: 7-Stage Agent Pipeline Logic

**User Story:** As a user, I want the Pipeline to discover, score, and rank companies and generate personalized outreach, so that I receive high-quality, targeted sales opportunities.

#### Acceptance Criteria

1. WHEN Step 1 (Company Discovery) executes, THE Pipeline_Service SHALL query the Serper API or SerpAPI to find companies matching the user's ICP description, industry, location, and company size.
2. WHEN Step 2 (Signal Harvesting) executes, THE Pipeline_Service SHALL retrieve buying signals (including hiring activity, funding events, and recent news) for each discovered company.
3. WHEN Step 3 (Signal Verification) executes, THE Pipeline_Service SHALL cross-verify each signal for accuracy and recency before passing it to the scoring stage.
4. WHEN Step 4 (ICP Scoring) executes, THE Pipeline_Service SHALL call the OpenAI Chat Completions API to score each company on a scale of 0 to 100 based on ICP fit and verified signals.
5. WHEN Step 5 (Ranking) executes, THE Pipeline_Service SHALL normalize ICP scores and rank all discovered companies in descending order of score.
6. WHILE the Run is in Auto Mode, WHEN Step 5 completes, THE Pipeline_Service SHALL automatically select the highest-ranked company as the selected company.
7. WHILE the Run is in Manual Mode, WHEN Step 5 completes, THE Pipeline_Service SHALL return the ranked company list to the Frontend for user selection via POST `/select-company`.
8. WHEN Step 6 (Contact Discovery) executes, THE Pipeline_Service SHALL identify a decision-maker Contact at the selected company, including name, title, and email address.
9. WHEN Step 7 (Outreach Generation) executes, THE Pipeline_Service SHALL call the OpenAI Chat Completions API to generate a personalized Email Draft referencing the company's verified signals and Contact's name and title.
10. WHILE the Run is in Auto Mode, WHEN Step 7 completes, THE Pipeline_Service SHALL make the Email Draft available for review and sending.
11. THE Pipeline_Service SHALL produce a result object conforming to the defined result data shape, including `companies`, `rankings`, `selected_company`, `contact`, and `email_draft` fields.

---

### Requirement 7: Results and Email Sending

**User Story:** As an authenticated user, I want to review the Pipeline results, edit the email draft, and send the outreach email, so that I can engage the best prospect.

#### Acceptance Criteria

1. WHEN a Run in Auto Mode completes, THE Frontend SHALL navigate to `/run/results` and display the top-ranked company card with ICP score, signals, contact information, and the editable Email Draft.
2. WHEN a Run in Manual Mode completes Step 5, THE Frontend SHALL display the ranked list of company cards at `/run/results` for user selection.
3. WHEN the user selects a company in Manual Mode, THE Frontend SHALL POST to `/select-company` and then display the Contact information and editable Email Draft for the selected company.
4. THE Frontend SHALL render the Email Draft in an editable text area, allowing the user to modify the content before sending.
5. WHEN the user clicks the "Send Email" button, THE Frontend SHALL POST to `/send-email` with the final email content and Contact details.
6. WHEN a POST request is made to `/send-email`, THE Email_Service SHALL send the email via SMTP using the configured Gmail App Password credentials.
7. IF the Email_Service fails to send the email, THEN THE Email_Service SHALL return an HTTP 500 error with a descriptive message, and THE Frontend SHALL display a toast notification with the error.
8. WHEN an email is successfully sent, THE History_Service SHALL update the corresponding Run record to mark the email as sent.

---

### Requirement 8: Run History

**User Story:** As an authenticated user, I want to view my past runs, so that I can track my outreach activity and review previous results.

#### Acceptance Criteria

1. WHEN a GET request is made to `/api/history` with a valid JWT, THE History_Service SHALL return a list of the authenticated user's past Runs in reverse chronological order.
2. THE History_Service SHALL store the following fields for each Run: timestamp, ICP query, selected company name, ICP score, and email sent status (boolean).
3. WHEN an authenticated user navigates to `/history`, THE Frontend SHALL display a table of past Runs with columns for date, ICP query, top company, score, and status.
4. WHEN the user clicks a row in the history table, THE Frontend SHALL expand that row to display the full result data and email sent status for that Run.
5. WHEN a Run completes, THE History_Service SHALL persist the Run record via POST `/api/history`.

---

### Requirement 9: Credit Management and Billing

**User Story:** As an authenticated user, I want to view my credit balance and purchase additional credits, so that I can continue running the Pipeline.

#### Acceptance Criteria

1. WHEN a GET request is made to `/api/credits` with a valid JWT, THE Credit_Service SHALL return the authenticated user's current credit balance.
2. WHEN an authenticated user navigates to `/credits`, THE Frontend SHALL display the current credit balance and a "Buy Credits" button.
3. WHEN the user initiates a credit purchase, THE Frontend SHALL display a demo checkout flow requesting a phone number.
4. WHEN a POST request is made to `/api/payments/demo/create` with a phone number, THE Payment_Service SHALL generate an OTP and return a payment session ID.
5. WHEN the user submits the OTP via POST `/api/payments/demo/{id}/submit`, THE Payment_Service SHALL validate the OTP and, if valid, add the purchased credits to the user's balance.
6. IF the submitted OTP is invalid or expired, THEN THE Payment_Service SHALL return an HTTP 400 error with a descriptive message.
7. WHEN a GET request is made to `/api/payments/demo/{id}/status`, THE Payment_Service SHALL return the current status of the payment session.
8. WHERE the `DEMO_OTP_DEBUG` environment variable is set to `true`, THE Payment_Service SHALL log the generated OTP to the server console to facilitate testing.

---

### Requirement 10: Frontend UI and UX Standards

**User Story:** As a user, I want a visually polished, responsive, and consistent interface, so that FireReach feels professional and easy to use.

#### Acceptance Criteria

1. THE Frontend SHALL apply a dark mode theme globally using `#0a0a0a` as the base background color and `#ff4e00` / `#ff8c42` as primary accent colors.
2. THE Frontend SHALL use a bold geometric display font (Barlow Condensed or Bebas Neue) for headings and a clean sans-serif font for body text.
3. THE Frontend SHALL use Framer Motion to animate page transitions and stagger the reveal of Agent step items in the timeline.
4. THE Frontend SHALL render company and result cards using a glassmorphism style with a subtle border glow effect on hover.
5. THE Frontend SHALL render primary call-to-action buttons with high contrast and a fire-glow hover effect.
6. WHEN an API error occurs, THE Frontend SHALL display a toast notification with a human-readable error message.
7. THE Frontend SHALL be a single-page application using React Router, with routes for `/`, `/login`, `/signup`, `/dashboard`, `/run`, `/run/active`, `/run/results`, `/history`, and `/credits`.
8. WHEN an authenticated user accesses a protected route without a valid JWT, THE Frontend SHALL redirect the user to `/login`.

---

### Requirement 11: Environment Configuration

**User Story:** As a developer, I want all sensitive credentials and configuration values to be managed via environment variables, so that the application is secure and portable across environments.

#### Acceptance Criteria

1. THE Pipeline_Service SHALL read the OpenAI API key from the `OPENAI_API_KEY` environment variable and the model name from `OPENAI_MODEL` (defaulting to `gpt-4o-mini`).
2. THE Pipeline_Service SHALL read Serper API credentials from `SERPER_API_KEY` and SerpAPI credentials from `SERP_API_KEY`.
3. THE Email_Service SHALL read the sender email address from `SENDER_EMAIL` and the Gmail App Password from `SENDER_EMAIL_APP_PASSWORD`.
4. THE Auth_Service SHALL read the JWT signing secret from the `JWT_SECRET` environment variable.
5. THE Payment_Service SHALL read the `DEMO_OTP_DEBUG` flag from the environment to control OTP debug logging.
