# 🚀 CareerPilot — AI-Powered Job Application & Placement Management System

[![Build & Test Status](https://img.shields.io/badge/Tests-63%2F63%20Passed%20(100%25)-emerald?style=for-the-badge&logo=jest)](https://github.com)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B%20%7C%2022-green?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Local%20%2F%20Atlas-forestgreen?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-1.5_Flash-orange?style=for-the-badge&logo=google)](https://deepmind.google/technologies/gemini/)

> **CareerPilot** is an enterprise-grade full-stack recruitment, campus placement orchestration, and AI-assisted career management platform designed to streamline hiring workflows for students, college placement cells, and corporate partners.

---

## 📌 Table of Contents
1. [Key Features](#-key-features)
2. [System Architecture & Data Flow](#-system-architecture--data-flow)
3. [Technology Stack](#-technology-stack)
4. [Security & Production Hardening](#-security--production-hardening)
5. [Seed Credentials for Demo Evaluation](#-seed-credentials-for-demo-evaluation)
6. [Getting Started & Installation](#-getting-started--installation)
7. [Running the Automated Test Suite](#-running-the-automated-test-suite)
8. [API Documentation](#-api-documentation)
9. [Screenshots & Visual Evidence](#-screenshots--visual-evidence)

---

## 🌟 Key Features

### 🎓 1. Student Portal
- **Job Discovery with Academic Pre-Flight Filtering**: Instant academic eligibility evaluation evaluating candidate CGPA cutoff, permitted branches, eligible graduation year, and application deadlines.
- **Interactive Kanban Application Tracker (`@hello-pangea/dnd`)**: Full drag-and-drop stage updates across 6 stages (`Applied`, `Under Review`, `Shortlisted`, `Interview Scheduled`, `Selected`, `Rejected`) with optimistic UI rendering, error rollbacks, and alternate searchable Table View.
- **Student Analytics Dashboard**: Real-time KPI summary cards, Recharts application status donut chart, monthly submission cadence bar chart, and upcoming scheduled interview alerts.
- **Profile & Academic Settings**: Comprehensive profile customizer with interactive skill tag management, CGPA, graduation batch, and branch configurations.

### 🤖 2. Gemini AI Power Suite (Backend-Only Orchestration)
- **ATS Resume Analyzer**:
  - Secure PDF/DOCX ingestion with binary magic-byte verification (`%PDF-`, `PK\x03\x04`).
  - Text extraction powered by `pdf-parse` and `mammoth`.
  - Detailed ATS score gauge (0–100), structure diagnostics, detected skill badges, missing keywords, and section-by-section bullet improvements.
- **Resume vs Job Description Matcher**:
  - Semantic alignment score between candidate resume and target job opening.
  - Granular keyword overlap analysis and actionable resume adjustment recommendations.
- **AI Job Recommendation Engine**:
  - Hybrid matching pipeline combining deterministic academic pre-filtering, Jaccard skill-set overlap, role/location bonus scoring, and Gemini semantic re-ranking.
  - Strict database ID verification rejecting hallucinated references.
- **Interactive Technical & Behavioral Mock Interview Preparation**:
  - 10 curated categories: Java, Python, JavaScript, React, Node.js, SQL, DBMS, OOP, DSA, and HR behavioral.
  - Tailored prompt generation based on candidate role and difficulty level.
  - Practice mode with live answer evaluation: numeric score (0–10), constructive feedback, recognized strengths, areas for technical refinement, and sample model answers.
  - Complete session performance telemetry stored in `AIAnalysisHistory`.
- **Deterministic Offline Fallback Engine**:
  - Zero-failure resilience: if `GEMINI_API_KEY` is omitted or rate-limited, CareerPilot seamlessly transitions to deterministic rule-based algorithms with zero user-facing disruptions.

### 🏢 3. Placement Officer Command Center
- **Student Cohort Directory**: Search and filter students by academic branch, minimum CGPA, batch year, and skill sets with live application counts and placement statuses (`Placed` vs `Seeking Placement`).
- **Cross-Job Candidate Pipeline**: Centralized applicant review across all posted campus openings with direct stage transition modals, interview datetime schedulers, feedback notes, audit trail history, and student in-app notifications.
- **Campus Placement Drives**: Schedule and coordinate campus recruitment sprint drives with venue, dates, eligibility criteria, and round breakdown.
- **Institutional Placement Metrics**: Departmental conversion rate breakdown visualized using Recharts `BarChart`.

### 🛡️ 4. System Administrator Governance Console
- **User Governance & Role Security**: Platform-wide user management, instant account activation/deactivation with self-deactivation protection and immediate JWT invalidation, and pending placement officer approval workflows.
- **Corporate Partner Directory**: Manage hiring partners classified by corporate tier (`Startup`, `Mid-Size`, `Enterprise`, `FAANG+`) with live job opening telemetry.
- **Platform Telemetry**: Global system metrics, application status distribution, and Gemini AI operations audit trail.

---

## 🏛️ System Architecture & Data Flow

```mermaid
flowchart TD
    subgraph Client ["Client Layer (React 18 + Vite + Tailwind CSS)"]
        UI[Responsive SPA Frontend]
        Router[React Router DOM v6]
        AuthCtx[Auth Context & JWT Store]
        Kanban[Drag & Drop Kanban Board]
        Charts[Recharts Telemetry]
    end

    subgraph Server ["Server Layer (Node.js + Express REST API)"]
        Security[Helmet + CORS + Rate Limiter + Mongo Sanitize + HPP]
        JWTAuth[JWT Bearer Middleware + RBAC Guard]
        Controllers[Controller Layer]
        Services[Service Orchestration Layer]
        AIProxy[Gemini AI Client + Zod Schemas + Fallback]
    end

    subgraph Data ["Persistence Layer (MongoDB)"]
        MModels[(Mongoose Models\nUsers, Jobs, Applications,\nResumes, Drives, AI History)]
    end

    UI -->|HTTP / JSON + JWT| Security
    Security --> JWTAuth
    JWTAuth --> Controllers
    Controllers --> Services
    Services --> MModels
    Services --> AIProxy
    AIProxy -->|Prompt Sanitization| GeminiAPI[(Google Gemini 1.5 Flash)]
```

---

## 💻 Technology Stack

| Domain | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite | High-performance SPA with client-side routing |
| **Styling** | Tailwind CSS, Lucide React | Modern, clean UI system with custom palette |
| **Data Viz** | Recharts | Donut charts, cadence bar charts, branch analytics |
| **Interactivity** | `@hello-pangea/dnd` | Accessible drag-and-drop Kanban interface |
| **Backend** | Node.js 20+, Express.js | Layered MVC architecture (Routes → Controllers → Services → Models) |
| **Database** | MongoDB & Mongoose | Document datastore with schema constraints & indexing |
| **AI Integration** | Google Gemini (`gemini-1.5-flash`) | Structured JSON generation via Zod schema enforcement |
| **File Parsing** | `multer`, `pdf-parse`, `mammoth` | Magic-byte verified file extraction |
| **Security** | Helmet, bcryptjs, express-rate-limit, express-mongo-sanitize, hpp | Defense-in-depth API protection |
| **Testing** | Jest, Supertest, `mongodb-memory-server` | 100% integration test suite coverage (63 tests) |

---

## 🔒 Security & Production Hardening

- **JWT Authentication & Token Revocation**: Stateless Bearer tokens with 7-day expiration. Deactivated accounts are rejected at the middleware level on every authenticated request.
- **Password Protection**: Multi-round hashing with `bcryptjs` (salt rounds: 12) with zero plaintext password leaks in model queries (`select: false`).
- **NoSQL Query Injection Prevention**: Enforced via `express-mongo-sanitize`, stripping `$` and `.` operators from query strings and request bodies.
- **HTTP Parameter Pollution**: Shielded using `hpp` middleware.
- **Secure File Upload**: Strict 5MB size limit using Multer memory storage combined with file signature magic-byte verification (`%PDF-` for PDFs and `PK\x03\x04` for Word documents).
- **Prompt Injection Defense**: All candidate resumes and external texts passed to Google Gemini are bounded within explicit delimiters (`<<<START_UNTRUSTED_RESUME>>>` ... `<<<END_UNTRUSTED_RESUME>>>`) and sanitized against prompt override attempts.

---

## 🔑 Seed Credentials for Demo Evaluation

Run `npm run seed` to populate the database with realistic sample data:

| Role | Email Address | Password | Permissions & Scope |
| :--- | :--- | :--- | :--- |
| **Student** | `student@apex.edu` | `Student123!` | Job search, Kanban tracker, resume analysis, mock interviews |
| **Placement Officer** | `officer@apex.edu` | `Officer123!` | Student cohort directory, application stage updater, placement drives |
| **System Admin** | `admin@careerpilot.com` | `AdminSecure123!` | User governance, account activation/deactivation, corporate partners |

---

## 🚀 Getting Started & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (version 20.x or 22.x recommended)
- [MongoDB](https://www.mongodb.com/) (running locally on port `27017` or a MongoDB Atlas URI)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/CareerPilot.git
cd CareerPilot
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file inside the `server/` directory (or copy from `server/.env.example`):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/careerpilot
JWT_SECRET=super_secret_careerpilot_jwt_key_2025_at_least_32_chars
JWT_EXPIRES_IN=7d

# Optional: Add your Gemini API Key (system uses deterministic fallback if omitted)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash
```

### 4. Seed the Database
```bash
npm run seed
```
*Seeds 1 Admin, 2 Placement Officers, 20 Students, 12 Corporate Partners, 40 Realistic Job Openings, and 2 Placement Drives.*

### 5. Start the Application
Run both backend API and Vite frontend in development mode:
```bash
# Terminal 1: Start Backend API (Port 5000)
npm run server

# Terminal 2: Start Frontend Client (Port 5173)
npm run client
```

Open your browser at **`http://localhost:5173`**.

---

## 🧪 Running the Automated Test Suite

CareerPilot includes an end-to-end integration test suite with in-memory MongoDB execution:

```bash
npm test
```

### Test Suite Summary:
```text
PASS tests/admin_officer.test.js    (11/11 passed)
PASS tests/interview.test.js        (10/10 passed)
PASS tests/recommendations.test.js  (8/8 passed)
PASS tests/resume.test.js           (5/5 passed)
PASS tests/applications.test.js     (10/10 passed)
PASS tests/jobs.test.js             (9/9 passed)
PASS tests/auth.test.js             (10/10 passed)

Test Suites: 7 passed, 7 total
Tests:       63 passed, 63 total (100% Pass Rate)
Snapshots:   0 total
Time:        89.462 s
```

---

## 📡 API Documentation

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Register new student or placement officer | Public |
| `POST` | `/login` | Authenticate and obtain JWT token | Public |
| `GET` | `/me` | Get current authenticated user profile | Protected |
| `POST` | `/forgot-password` | Generate 15-minute hashed password reset token | Public |
| `POST` | `/reset-password/:token` | Reset password using valid token | Public |

### Jobs & Discovery (`/api/v1/jobs`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Paginated search, faceted filters, and sorting | Public / Student |
| `GET` | `/:id` | Job details with candidate academic eligibility evaluation | Public / Student |
| `POST` | `/:id/bookmark` | Toggle bookmarked job | Student |
| `GET` | `/bookmarks/my` | List student bookmarks | Student |
| `POST` | `/` | Post campus job opening | Placement Officer, Admin |
| `PUT` | `/:id` | Modify job opening (enforces ownership) | Placement Officer, Admin |

### Applications & Tracker (`/api/v1/applications`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/` | Submit application with pre-flight eligibility check | Student |
| `GET` | `/my` | Get student applications list | Student |
| `GET` | `/:id` | Get application details (enforces ownership) | Student |
| `PATCH` | `/:id/status` | Update stage on Kanban board (`statusHistory` audit) | Student |
| `PATCH` | `/:id/notes` | Update personal application notes & recruiter info | Student |
| `GET` | `/stats/student` | Fetch dashboard analytics and Recharts series | Student |
| `DELETE` | `/:id` | Archive application from board | Student |

### AI Power Suite (`/api/v1/ai`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/resume/upload` | Upload PDF/DOCX with magic-byte verification | Student |
| `POST` | `/resume/analyze` | Run ATS diagnostics & skill extraction | Student |
| `POST` | `/resume/match-job` | Evaluate match % against job description | Student |
| `GET` | `/resume/history` | Retrieve previous AI resume analyses | Student |
| `GET` | `/recommendations` | Get hybrid AI recommended jobs with re-ranking | Student |
| `POST` | `/interview/generate` | Generate mock interview questions across 10 categories | Student |
| `POST` | `/interview/evaluate` | Submit practice answer for AI scoring & feedback | Student |
| `GET` | `/interview/history` | List mock interview session history | Student |

### Placement Officer & Admin (`/api/v1/officer` & `/api/v1/admin`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/officer/students` | Search and filter student cohort directory | Officer, Admin |
| `GET` | `/officer/applications` | Review applicants across posted jobs | Officer, Admin |
| `PATCH` | `/officer/applications/:id/stage` | Update application stage with audit & student notification | Officer, Admin |
| `GET` | `/officer/drives` | List campus placement drives | Officer, Admin |
| `POST` | `/officer/drives` | Schedule new campus recruitment drive | Officer, Admin |
| `GET` | `/officer/stats` | Institutional placement metrics & branch breakdown | Officer, Admin |
| `GET` | `/admin/users` | Platform user governance directory | Admin |
| `PATCH` | `/admin/users/:id/toggle-status` | Toggle user active/inactive status | Admin |
| `PATCH` | `/admin/users/:id/approve-officer` | Approve pending placement officer | Admin |
| `GET` | `/admin/companies` | List corporate recruitment partners | Admin |
| `POST` | `/admin/companies` | Register corporate partner | Admin |
| `GET` | `/admin/stats` | Platform-wide telemetry & AI operations audit | Admin |

---

## 📷 Screenshots & Visual Evidence

| View | Screenshot |
| :--- | :--- |
| **Student Dashboard** | Recharts status breakdown donut, monthly cadence, upcoming interview schedule |
| **Kanban Tracker** | 6-column drag-and-drop board with optimistic update & recruiter cards |
| **Job Discovery** | Search, faceted filters, salary range, and eligibility badge |
| **ATS Resume Analyzer** | 0-100 ATS gauge, formatting checks, skills cloud, missing keywords |
| **Job Recommendations** | AI match gauge, rationale summary, matched/missing skill pills |
| **Mock Interview Terminal** | Interactive practice terminal with live evaluation & model answers |
| **Officer Command Center** | Student cohort directory, stage update modal, placement analytics |
| **Admin Governance Console** | User governance, account status toggling, corporate partners |

*(Full high-resolution visual evidence artifacts are recorded in [`walkthrough.md`](file:///C:/Users/janvi/.gemini/antigravity/brain/fd827696-b0e9-49f8-8054-13d6e0a6e2b0/walkthrough.md)).*

---

## 📄 License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
