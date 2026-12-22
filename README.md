# Academic Risk Radar

> An academic early-warning and mentoring intervention platform that consolidates student risk signals from attendance, assessment marks, assignments, LMS activity, and week-over-week trends — surfacing at-risk students early so mentors can intervene before it is too late.

Built as a **TypeScript monorepo** using **Next.js 14 (App Router)**, **Node.js / Express**, **MongoDB**, **Redis + BullMQ**, and a pure deterministic scoring engine with role-based dashboards for students, instructors, mentors, HoDs, deans, and admins.

---

## Key Features

| Feature | Description |
|---|---|
| **Deterministic Risk Scoring (M3)** | Pure TypeScript weighted scoring engine combining 5 deficit and trend signals into a 0–100 score and risk band |
| **Trend & Anomaly Detection (M4)** | Tracks week-over-week rolling baselines and identifies sudden drops or persistent decline patterns |
| **Hierarchical Alert Routing (M5)** | Routes alerts to assigned mentors with automated 48-hour SLA escalation to HoDs and Deans |
| **Intervention Tracking (M6)** | Mentors log follow-ups, schedule meetings, and record outcomes from the mentor inbox and interventions view |
| **Role-Based Dashboards (M7)** | Tailored views for Students, Instructors, Mentors, HoDs, Deans, and Admins with light and warm-dark themes |
| **Academic Terms & Roster Ingestion (M1/M8)** | Pre-validated CSV ingestion for attendance/assessments, section student rosters, and multi-CSV term onboarding |
| **Explainable Scoring & Audit Trail** | Every risk snapshot ranks contributing factors; model version previews and admin actions emit immutable audit entries |
| **Password Recovery & Zero-Trust RBAC** | JWT authentication, strict student profile isolation, rate-limited endpoints, and OTP-based forgot-password flow |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Recharts, Lucide Icons, Zod |
| **Backend API** | Node.js, Express, TypeScript, Mongoose, `express-rate-limit`, JWT (`jsonwebtoken`), `bcryptjs` |
| **Database & Queue** | MongoDB 7.0, Redis 7.2 + BullMQ (workers & repeatable job scheduler) |
| **Scoring Engine** | Pure TypeScript (`@academic-risk-radar/scoring-engine`, zero framework dependencies) |
| **Shared Types** | `@academic-risk-radar/shared-types` monorepo package |
| **Containerization & Deploy** | Docker Compose (`infra/docker-compose.yml`), Render (`render.yaml`), Vercel (`vercel.json`) |
| **Monorepo Tool** | npm Workspaces |

---

## System Architecture & Data Flow

```mermaid
flowchart LR
    subgraph SOURCES["Data Sources"]
        direction TB
        A1["CSV Uploads (Attendance / Marks / Terms)"]
        A2["LMS Activity"]
        A3["Assignment Submissions"]
    end

    subgraph INGEST["M1 — Ingestion & Normalisation"]
        B["Parse · Validate · Deduplicate · Quarantine"]
    end

    subgraph PROFILE["M2 — Student Profile"]
        C["Aggregate academic history\nper student per subject"]
    end

    subgraph SCORE["M3 — Risk Scoring Engine"]
        D["Weighted Score 0–100\nAttendance 30% · Marks 25%\nMissing Assignments 20% · Trend 15% · LMS 10%"]
    end

    subgraph DETECT["M4 — Trend & Anomaly"]
        E["Week-over-week rolling baseline\nDeterioration detection"]
    end

    subgraph ALERT["M5 — Alert Routing & Escalation"]
        F["Risk band threshold crossed\nMentor Inbox -> HoD / Dean SLA Escalation"]
    end

    subgraph OUTPUTS["Outputs"]
        direction TB
        G1["Role-Based Dashboards (M7)"]
        G2["Mentor Inbox & Meetings (M5)"]
        G3["Intervention Tracker (M6)"]
        G4["Admin, Terms & Audit Panel (M8)"]
    end

    A1 & A2 & A3 --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G1 & G2 & G3 & G4
```

---

## Project Structure

```text
academic-risk-radar/
├── apps/
│   ├── api/                        # Node.js + Express REST API
│   │   ├── src/
│   │   │   ├── server.ts           # Express app, CORS, rate limiters, /health, /ready
│   │   │   ├── auth/               # JWT auth, RBAC middleware, OTP password reset
│   │   │   ├── db/                 # MongoDB connection & Mongoose schemas
│   │   │   ├── lib/                # Rate limiter & shared API helpers
│   │   │   └── modules/
│   │   │       ├── ingestion/      # M1 — CSV/instructor imports & teaching assignments
│   │   │       ├── profile/        # M2 — Student academic profile aggregation
│   │   │       ├── scoring/        # M3 — Risk scoring engine integration & queue
│   │   │       ├── trends/         # M4 — Trend detection & deterministic seeders
│   │   │       ├── alerts/         # M5 — Alert routing & SLA escalation
│   │   │       ├── interventions/  # M6 — Intervention & outcome tracking
│   │   │       ├── analytics/      # M7 — Section rosters & institutional reporting
│   │       │       └── admin/          # M8 — Model versions, academic terms & audit log
│   │   └── tests/                  # Node test runner suites (RBAC, auth, modules, health)
│   │
│   ├── web/                        # Next.js 14 frontend (App Router)
│   │   └── app/
│   │       ├── layout.tsx          # Root layout & theme setup
│   │       ├── tokens.css          # Light & warm-dark CSS design tokens
│   │       ├── login/              # Login & OTP forgot-password modal
│   │       ├── (student)/risk/     # Student standing, attendance & assessment history
│   │       ├── (instructor)/sections/ # Instructor sections, roster & CSV upload
│   │       ├── (mentor)/inbox/     # Mentor alert inbox, student modal & meetings
│   │       ├── (mentor)/interventions/ # Intervention log & outcome tracking
│   │       ├── (hod)/hod-dashboard/    # HoD supervised alerts & escalations
│   │       ├── (dean)/dean-dashboard/  # Dean cross-department retention overview
│   │       └── (admin)/            # /model-versions, /terms, /connectors, /audit
│   │
│   └── workers/                    # BullMQ background workers & repeatable scheduler
│       └── src/
│           ├── ingestion.worker.ts # Async academic data ingestion worker
│           ├── scoring.worker.ts   # Async risk snapshot recalculation worker
│           ├── escalation.worker.ts # SLA escalation worker
│           └── scheduler.ts        # Nightly scoring (02:00 UTC) & 15m SLA checks
│
├── packages/
│   ├── shared-types/               # Canonical TypeScript interfaces & enums
│   ├── scoring-engine/             # Pure deterministic scoring algorithm & unit tests
│   └── config/                     # Shared TypeScript / ESLint configs
│
├── docs/                           # Architecture, OpenAPI 3.1 spec, design system & plans
├── infra/
│   └── docker-compose.yml          # MongoDB + Redis + API + Workers + Web local stack
├── render.yaml                     # Render Docker deployment blueprint for API
├── vercel.json                     # Vercel Next.js deployment config for Web
├── package.json                    # Monorepo root (npm workspaces)
└── tsconfig.json                   # Root TypeScript configuration
```

---

## Risk Scoring Model

The scoring engine (`packages/scoring-engine/src/engine.ts`, default `v1.0.0`) computes a **composite risk score (0–100)** from five weighted signal factors:

| Factor | Weight | Description |
|---|---|---|
| `attendance_deficit` | **30%** (`0.30`) | `1.0 - attendanceRate` |
| `assessment_deficit` | **25%** (`0.25`) | `1.0 - assessmentAvg` |
| `missing_assignments` | **20%** (`0.20`) | Ratio of missing assignments (`0.0–1.0`) |
| `trend_deterioration` | **15%** (`0.15`) | Week-over-week deterioration signal (`0.0–1.0`) |
| `lms_engagement_deficit` | **10%** (`0.10`) | `1.0 - lmsEngagementRatio` |

**Risk Bands** (upper-bound exclusive thresholds):

| Band | Score Range | Threshold |
|---|---|---|
| **Low** | `0 – 25` | `<= 0.25` |
| **Moderate** | `26 – 50` | `> 0.25` and `<= 0.50` |
| **High** | `51 – 75` | `> 0.50` and `<= 0.75` |
| **Critical** | `76 – 100` | `> 0.75` |

Each `RiskSnapshot` sorts contributing factors descending by contribution so mentors can immediately see *why* a student is flagged.

---

## Getting Started

### Prerequisites
- **Node.js** v20+ / v22+
- **npm** v10+
- **Docker** (for MongoDB, Redis, API, Workers, and Web via Docker Compose)

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/pawannyadav05/academic-risk-radar.git
cd academic-risk-radar

# 2. Configure environment variables
cp .env.example .env

# 3. Install all workspace dependencies
npm install

# 4. Build packages and verify TypeScript across the monorepo
npm run build --workspace=@academic-risk-radar/shared-types
npm run build --workspace=@academic-risk-radar/scoring-engine
npm run typecheck

# 5. Start full container stack (MongoDB, Redis, API, Workers, Web)
docker compose -f infra/docker-compose.yml up -d --build

# 6. Seed deterministic Term 26271 demo dataset
npm run seed:demo
```

### Service Endpoints
- **Web Application**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:4000/api/v1](http://localhost:4000/api/v1)
- **API Status**: [http://localhost:4000/](http://localhost:4000/)
- **Liveness Probe**: [http://localhost:4000/health](http://localhost:4000/health)
- **Readiness Probe** (MongoDB + Redis): [http://localhost:4000/ready](http://localhost:4000/ready)

---

## Demo Dataset & Institutional Accounts (Term 26271)

`npm run seed:demo` populates **Term `26271`** with:
- **2 Sections**: `K1P2AQ` and `K1P2BR` (30 students each = **60 students** total, IDs `12409901`–`12409960`)
- **4 Subjects per section**: `CSE310`, `INT331`, `PEA305`, `MTH302`
- **4 Quizzes per subject per student** (960 assessment records), plus 4 weeks of attendance, assignments, LMS activity, and multi-week `RiskSnapshot`s

Default password for all seeded accounts: `Password123!`

| Role | Login Identifier | Primary Route | Scope / Context |
|---|---|---|---|
| **Instructor / Mentor 1** | `21034` or `rajesh.21034@radar.edu` | `/sections`, `/inbox` | Prof. Rajesh Iyer · `K1P2AQ`, `K1P2BR` |
| **Instructor / Mentor 2** | `21035` or `meera.21035@radar.edu` | `/sections`, `/inbox` | Dr. Meera Nambiar · `K1P2AQ`, `K1P2BR` |
| **Instructor / Mentor 3** | `21036` or `vikram.21036@radar.edu` | `/sections`, `/inbox` | Prof. Vikram Kulkarni · `K1P2AQ`, `K1P2BR` |
| **Instructor / Mentor 4** | `21037` or `ananya.21037@radar.edu` | `/sections`, `/inbox` | Dr. Ananya Deshmukh · `K1P2AQ`, `K1P2BR` |
| **HoD** | `21090` or `hod.21090@radar.edu` | `/hod-dashboard` | Dr. Sunita Rao · Department `CSE` SLA escalations |
| **Dean** | `21099` or `dean.21099@radar.edu` | `/dean-dashboard` | Prof. Arvind Verma · Cross-department retention |
| **Admin** | `ADM-001` or `admin@radar.edu` | `/model-versions`, `/terms` | Risk model weights, terms, connectors & audit trail |
| **Students (60)** | `12409901`–`12409960` (or `<id>@radar.edu`) | `/risk` | 30 Low, 15 Moderate, 10 High, 5 Critical |

---

## Core Business Logic & Verification

1. **Subject-Wise Attendance Averaging**: Instructors upload attendance percentages per subject (`CSE310`, `INT331`, `PEA305`, `MTH302`). Overall attendance is averaged across subjects.
2. **Assessment Marks & CGPA Decoupling**: Assessment uploads dynamically update `assessment_deficit` and recalculate risk snapshots without mutating the student's official institutional CGPA.
3. **Historical Assessment Persistence**: Past assessments are preserved with compound keys `(studentId, courseId, type, date)` and never overwritten.
4. **Async Queue + Immediate Recalculation**: Academic uploads enqueue BullMQ jobs while the API also performs an immediate snapshot recalculation so student and mentor views update right away.
5. **Student Profile Isolation (Zero-Trust RBAC)**: Students requesting another student's profile (e.g., `/api/v1/students/12409902/profile` while logged in as `12409901`) receive `HTTP 403 Forbidden`.

### Automated Verification Commands

```bash
# Verify TypeScript across all workspaces
npm run typecheck

# Run full workspace test suite
npm test

# Verify RBAC & negative access control
npm run test:rbac --workspace=@academic-risk-radar/api

# Verify authentication & session handling
npm run test:auth --workspace=@academic-risk-radar/api

# Verify pure scoring engine determinism & band boundaries
npm test --workspace=@academic-risk-radar/scoring-engine

# Inspect worker container logs
docker logs academic_risk_workers --tail 20
```

---

## Deployment

- **Frontend (Vercel)**: Configured via [`vercel.json`](vercel.json) (`npm run build:web`, output `apps/web/.next`). Set `NEXT_PUBLIC_API_URL` and `API_INTERNAL_URL` to your deployed API URL.
- **Backend API (Render)**: Configured via [`render.yaml`](render.yaml) using `apps/api/Dockerfile`. Configure `MONGO_URI`, `REDIS_URL`, `JWT_SECRET`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and `CORS_ALLOWED_ORIGINS`.

---

## Privacy, DPDP Compliance & Integration Boundary

- **Purpose Limitation**: Academic records are processed strictly for timely mentoring, early-risk detection, and student support.
- **Data Minimization & Redaction**: Application and audit logs never record passwords, JWT tokens, raw student marks, or private counseling notes.
- **Integration Boundary**: Live institutional ERP/SIS, LMS APIs, and university SSO are deferred; data is ingested via validated CSV pipelines and deterministic seeding (`npm run seed:demo`), with OTP password recovery powered by Brevo when `BREVO_API_KEY` is configured.

---

## Documentation

Full project documentation is in [`docs/`](docs/):

| Document | Description |
|---|---|
| [`build-plan.md`](docs/build-plan.md) | System architecture, module boundaries & ownership |
| [`stage-wise-development-plan.md`](docs/stage-wise-development-plan.md) | Stage-by-stage development checklist |
| [`frontend-implementation-plan.md`](docs/frontend-implementation-plan.md) | Next.js App Router frontend plan |
| [`api-contract.md`](docs/api-contract.md) | REST endpoint specification & RBAC rules |
| [`openapi.yaml`](docs/openapi.yaml) | OpenAPI 3.1 API specification |
| [`model-specification.md`](docs/model-specification.md) | Scoring weights & risk band thresholds |
| [`design-system.md`](docs/design-system.md) | UI tokens, typography & component guidelines |
| [`glossary.md`](docs/glossary.md) | Canonical domain terminology |
