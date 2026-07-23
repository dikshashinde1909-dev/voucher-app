# Voucher Register — Expense Voucher Approval System

A full-stack replacement for a manual expense voucher approval process, built for
three roles: **Employee**, **Director**, and **Accounts Team**.

Stack: **React (Vite)** frontend · **Node.js / Express** backend · **PostgreSQL** database ·
**JWT** authentication · **Multer** for signature image uploads.

```
voucher-app/
├── backend/     Express API, PostgreSQL access, migrations
└── frontend/    React SPA (Vite)
```

---

## 1. Project Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ (running locally or reachable over the network)

### 1.1 Database

Create a database (any name — the example below uses `voucher_db`):

```bash
createdb voucher_db
```

### 1.2 Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, and JWT_SECRET
npm run migrate   # creates tables and seeds 3 demo users
npm run dev        # starts the API on http://localhost:5000 (or `npm start`)
```

Seed accounts (all use password `Password123!`):

| Role     | Email                |
| -------- | -------------------- |
| Employee | employee@example.com |
| Director | director@example.com |
| Accounts | accounts@example.com |

### 1.3 Frontend

```bash
cd frontend
npm install
npm run dev   # starts the SPA on http://localhost:5173
```

The Vite dev server proxies `/api` and `/uploads` to `http://localhost:5000`
(see `vite.config.js`), so no frontend `.env` is needed in development. For a
production build (`npm run build`), serve the resulting `dist/` folder behind
the same origin as the API, or update the proxy target / add a reverse proxy
rule for `/api` and `/uploads`.

---

## 2. Database Schema

**`users`**

| Column        | Type                                   | Notes                |
| ------------- | -------------------------------------- | -------------------- |
| id            | SERIAL PK                              |                      |
| name          | VARCHAR(150)                           |                      |
| email         | VARCHAR(150) UNIQUE                    | login identifier     |
| password_hash | VARCHAR(255)                           | bcrypt hash          |
| role          | ENUM('employee','director','accounts') |                      |
| department    | VARCHAR(100)                           | nullable             |
| employee_code | VARCHAR(50)                            | optional employee ID |
| created_at    | TIMESTAMP                              |                      |

**`vouchers`**

| Column                  | Type                                          | Notes                                    |
| ----------------------- | --------------------------------------------- | ---------------------------------------- |
| id                      | SERIAL PK                                     |                                          |
| voucher_number          | VARCHAR(30) UNIQUE                            | auto-generated, e.g. `VCH-2026-00001`    |
| voucher_date            | DATE                                          | defaults to creation date                |
| expense_date            | DATE                                          | required                                 |
| department              | VARCHAR(100)                                  | required                                 |
| expense_title           | VARCHAR(200)                                  | required                                 |
| expense_category        | VARCHAR(100)                                  | required                                 |
| expense_description     | TEXT                                          | optional                                 |
| amount                  | NUMERIC(12,2)                                 | required, must be > 0                    |
| employee_id             | INTEGER FK → users(id)                        | voucher owner                            |
| employee_signature_url  | VARCHAR(255)                                  | set on signature upload                  |
| status                  | ENUM('draft','pending','approved','rejected') | workflow state                           |
| director_signature_url  | VARCHAR(255)                                  | set when director signs                  |
| approval_date           | TIMESTAMP                                     | set on approval                          |
| rejection_reason        | TEXT                                          | required on rejection                    |
| reviewed_by             | INTEGER FK → users(id)                        | director who actioned the voucher        |
| created_at / updated_at | TIMESTAMP                                     | `updated_at` auto-maintained via trigger |

Migration files live in `backend/migrations/` and run in filename order via
`npm run migrate` (`001_init_schema.sql`, `002_seed_users.sql`). The runner is
idempotent — `IF NOT EXISTS` / `ON CONFLICT` guards make it safe to re-run.

---

## 3. API Documentation

All endpoints are prefixed with `/api`. Protected routes require
`Authorization: Bearer <token>`, obtained from `/auth/login`.

### Auth

| Method | Route         | Access                 | Description                               |
| ------ | ------------- | ---------------------- | ----------------------------------------- |
| POST   | `/auth/login` | Public                 | `{ email, password }` → `{ token, user }` |
| GET    | `/auth/me`    | Any authenticated user | Returns the decoded token payload         |

### Vouchers — Employee

| Method | Route                  | Access                       | Description                                                            |
| ------ | ---------------------- | ---------------------------- | ---------------------------------------------------------------------- |
| POST   | `/vouchers`            | Employee                     | Create a new voucher (always starts as `draft`)                        |
| PUT    | `/vouchers/:id`        | Employee (owner, draft only) | Edit a draft voucher                                                   |
| DELETE | `/vouchers/:id`        | Employee (owner, draft only) | Delete a draft voucher                                                 |
| POST   | `/vouchers/:id/submit` | Employee (owner)             | Move `draft` → `pending`; requires employee signature already uploaded |
| GET    | `/vouchers/mine`       | Employee                     | List the caller's own vouchers                                         |

### Vouchers — Director / Accounts

| Method | Route                    | Access             | Description                                                       |
| ------ | ------------------------ | ------------------ | ----------------------------------------------------------------- |
| GET    | `/vouchers`              | Director, Accounts | List all vouchers; supports query params below                    |
| GET    | `/vouchers/pending/list` | Director           | List vouchers awaiting approval                                   |
| POST   | `/vouchers/:id/approve`  | Director           | Move `pending` → `approved`; requires director signature uploaded |
| POST   | `/vouchers/:id/reject`   | Director           | Move `pending` → `rejected`; body: `{ rejection_reason }`         |

Query params accepted by `GET /vouchers`: `search`, `status`, `department`,
`category`, `dateFrom`, `dateTo`, `amountMin`, `amountMax`, `sortBy`
(`created_at` \| `amount` \| `expense_date` \| `voucher_number` \| `status`), `sortDir` (`asc` \| `desc`).

### Vouchers — Shared

| Method | Route                     | Access                                           | Description                                                              |
| ------ | ------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------ |
| GET    | `/vouchers/:id`           | Owner employee, Director, Accounts               | View a single voucher's full details                                     |
| POST   | `/vouchers/:id/signature` | Employee (own draft), Director (pending voucher) | Upload a signature image (`multipart/form-data`, field name `signature`) |

### Dashboards

| Method | Route                 | Access   | Description                                                    |
| ------ | --------------------- | -------- | -------------------------------------------------------------- |
| GET    | `/dashboard/employee` | Employee | Totals by status + amount claimed                              |
| GET    | `/dashboard/director` | Director | Pending count/amount, approved/rejected today, recent activity |
| GET    | `/dashboard/accounts` | Accounts | Totals by status + recently approved vouchers                  |

Uploaded signature images are served statically from `/uploads/signatures/<file>`.

---

## 4. Assumptions Made During Development

- The spec's workflow diagram shows `Submitted` flowing directly into
  `Pending Approval` with no separate action in between, so these are modeled
  as a single `pending` status rather than two distinct states.
- Voucher numbers are generated server-side from a PostgreSQL sequence in the
  format `VCH-<year>-<5-digit-sequence>` (e.g. `VCH-2026-00001`), satisfying
  "unique" and "auto-generated" without needing a separate numbering table.
- Signature images are stored on local disk under `backend/uploads/signatures`
  and referenced by URL in the database, rather than stored as binary blobs —
  simpler to serve and swap for S3/cloud storage later.
- "Download or print vouchers" for the Accounts Team is listed as optional in
  the spec and was not implemented; the voucher details page is print-friendly
  via the browser's native print function as a baseline.
- User accounts (and their roles) are provisioned directly in the database via
  the seed migration rather than through a self-service signup flow, since the
  spec describes three fixed internal roles rather than public registration.
- Amount is stored and displayed in Indian Rupees (₹), matching the seed
  data's Indian context; this is a display choice only and does not affect
  the schema (`NUMERIC(12,2)`, currency-agnostic).
- Rejected vouchers can be viewed by the employee (with the reason) but are
  not resubmittable in this version; the spec's Business Rule 5 makes
  submitted vouchers read-only for employees, so re-editing a rejected
  voucher was treated as out of scope rather than assumed.

---

## 5. Demo Walkthrough

1. Log in as `employee@example.com` → **Create Voucher** → fill in the form → **Save Draft**.
2. Open the voucher → upload a signature image → **Submit for Approval**.
3. Log out, log in as `director@example.com` → **Pending Approvals** → open the voucher.
4. Upload a director signature → **Approve** (or **Reject** with a reason).
5. Log in as `accounts@example.com` → **Dashboard** / **All Vouchers** to see it reflected for reimbursement processing.
