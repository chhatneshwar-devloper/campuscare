# CampusCare — Smart Student Complaint & Campus Assistance Management System

CampusCare is a production-quality Full-Stack MERN + Real-Time + AI web application built to streamline student grievance redressal, campus facility maintenance, SLA escalation, and day-to-day campus assistance services.

---

## 1. Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Lucide React Icons, Recharts, React Hook Form + Zod, Leaflet / OpenStreetMap, Socket.IO Client
- **Backend:** Node.js, Express.js, REST API, JWT Authentication, bcryptjs, Role-Based Access Control (RBAC), Zod Validation, Helmet, Rate Limiting, NoSQL Query Sanitization, `node-cron`, Socket.IO
- **Database:** MongoDB + Mongoose ODM (20+ structured collections with indexes and references)
- **Integrations (with graceful fallback when keys are absent):**
  - **Google Gemini API** (`GEMINI_API_KEY`) — Bilingual (English/Hindi) AI Complaint Assistant, categorization, rewriting, and summarization
  - **Cloudinary** (`CLOUDINARY_*`) — Image, video, and document uploads (falls back to local `/uploads` disk storage)
  - **Nodemailer** (`SMTP_*`) — Email notifications & password resets (falls back to in-app notifications + console logs)
  - **OpenStreetMap / Leaflet** — Interactive campus map & pin picker

---

## 2. Project Structure

```text
campuscare/
├── client/                  # React + Vite + Tailwind CSS Frontend
│   ├── src/
│   │   ├── components/      # Reusable UI & Layouts (DashboardLayout, PublicLayout, Toasts)
│   │   ├── constants/       # Categories, statuses, priorities, color maps
│   │   ├── context/         # AuthContext & SocketContext (real-time notifications)
│   │   ├── pages/           # Student, Staff, Admin, AI, Map, Services & Auth pages
│   │   └── services/        # Axios API client with JWT & session expiration interceptors
├── server/                  # Node.js + Express + Mongoose Backend
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── constants/       # Domain enums, SLA defaults, category-department map
│   │   ├── controllers/     # Auth, Complaints, AI, Notifications, Admin, Campus Services
│   │   ├── jobs/            # node-cron SLA deadline reminder & auto-escalation job
│   │   ├── middleware/      # JWT auth, RBAC authorizeRoles, Zod validateBody, error handlers
│   │   ├── models/          # 21 Mongoose schemas (Users, Complaints, Departments, etc.)
│   │   ├── routes/          # Modular REST API routers
│   │   ├── scripts/         # Sample database seed script (seed.js)
│   │   ├── services/        # AI, Email, Notification, Upload, AuditLog, Deadline services
│   │   ├── utils/           # Privacy serializer, NoSQL sanitizer, Duplicate similarity engine
│   │   └── validators/      # Zod schemas
│   └── tests/               # Automated integration tests (node --test + supertest)
├── .env.example
├── package.json
└── README.md
```

---

## 3. Installation & Setup

### Prerequisites
- **Node.js** v18+ (tested on Node v26 LTS)
- **MongoDB** (local `mongod` on `mongodb://127.0.0.1:27017/campuscare` OR a free **MongoDB Atlas** URI)

### Step 1: Install Dependencies
From the `campuscare/` root folder:
```bash
npm install
npm --prefix server install
npm --prefix client install
```
*(Or run `npm run install:all`)*

### Step 2: Configure Environment Variables
Copy `.env.example` into `server/.env` (and optionally `client/.env`):
```bash
cp server/.env.example server/.env
```
Update `server/.env`:
- `MONGODB_URI`: Your MongoDB connection string (local or MongoDB Atlas)
- `JWT_SECRET`: A strong random secret string (32+ characters)
- `GEMINI_API_KEY`: *(Optional)* Your Google AI Studio Gemini API key
- `CLOUDINARY_*`: *(Optional)* Cloudinary credentials for cloud media storage
- `SMTP_*`: *(Optional)* SMTP credentials for live email delivery

> **No external API keys yet?** CampusCare detects missing optional keys and automatically uses honest, functional local fallbacks (rule-based bilingual drafting fallback, local `/uploads` storage, and in-app/console email logging) without throwing errors or faking external responses.

### Step 3: Seed Sample Demo Data
```bash
npm run seed
```
This populates sample departments, hostels, rooms, campus map buildings, demo complaints, announcements, timetables, library books, mess menu, bus routes, emergency contacts, and demo user accounts.

### Step 4: Run Development Servers
From `campuscare/` root:
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api`

---

## 4. Sample Demo Accounts (Fake Sample Data)

All demo accounts share the sample password **`Demo@1234`**:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Student** | `student@campuscare.edu` | `Demo@1234` | Aarav Sharma (B.Tech CSE, Sem 5, Roll `CS2024-042`) |
| **Department Staff** | `staff@campuscare.edu` | `Demo@1234` | Rajesh Kumar (IT & Lab Services) |
| **Maintenance Staff** | `maintenance@campuscare.edu` | `Demo@1234` | Anil Deshmukh (Facilities & Maintenance) |
| **Administrator** | `admin@campuscare.edu` | `Demo@1234` | Dr. Meera Nair (Full Admin & Analytics) |

---

## 5. REST API Overview

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register student account
- `POST /api/auth/login` — Login and receive JWT
- `POST /api/auth/logout` — Logout + audit log
- `POST /api/auth/forgot-password` — Request password reset
- `POST /api/auth/reset-password` — Reset password with token
- `GET /api/auth/me` — Current user profile + integration status
- `PATCH /api/auth/profile` — Update profile & email notification preferences
- `PATCH /api/auth/change-password` — Change password
- `POST /api/auth/avatar` — Upload profile picture

### Complaints (`/api/complaints`)
- `GET /api/complaints/map` — Public non-sensitive mapped complaints
- `POST /api/complaints` — Submit complaint (multipart images/videos + SLA + anonymous toggle)
- `GET /api/complaints` — List role-scoped complaints with filters & pagination
- `GET /api/complaints/:id` — Get complaint by `_id` or `trackingId` + timeline + feedback
- `PATCH /api/complaints/:id/status` — Staff/Admin status update + resolution proof
- `PATCH /api/complaints/:id/assign` — Admin assignment or Staff self-accept
- `POST /api/complaints/:id/notes` — Add public reply or staff internal note
- `POST /api/complaints/:id/reopen` — Reopen resolved/rejected complaint
- `POST /api/complaints/:id/feedback` — Submit 1–5 resolution rating (once per resolution cycle)
- `POST /api/complaints/:id/support` — Join an existing similar complaint

### AI & Duplicate Detection (`/api/ai`)
- `POST /api/ai/complaint-assistant` — Bilingual (EN/HI) drafting with PII redaction & consent check
- `POST /api/ai/categorize` — Suggest complaint category & priority
- `POST /api/ai/summarize` — Staff/Admin concise complaint summary
- `POST /api/ai/duplicate-check` — Similarity check against active non-sensitive complaints

### Notifications, Admin & Campus Services
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `GET /api/admin/analytics`, `GET /api/admin/reports/csv`, `GET/POST/PATCH /api/admin/users`, `GET/POST/PATCH /api/admin/departments`, `GET/POST/DELETE /api/admin/locations`, `GET /api/admin/audit-logs`, `GET/PATCH /api/admin/settings`, `POST /api/admin/escalations/run`
- `/api/services/lost-found`, `/api/services/announcements`, `/api/services/timetables`, `/api/services/library/books`, `/api/services/hostels`, `/api/services/mess`, `/api/services/transport/routes`, `/api/services/maintenance`, `/api/services/emergency`

---

## 6. Running Automated Tests

The backend test suite uses Node's built-in test runner (`node --test`), `supertest`, and `mongodb-memory-server`:
```bash
npm test
```
Tests verify:
1. Authentication & protected route enforcement
2. Role-based access control (Student vs Staff vs Admin)
3. Complaint submission & tracking ID generation
4. Staff assignment
5. Status updates & real-time/in-app notification creation
6. Anonymous complaint identity masking & public map privacy
7. Resolution feedback & duplicate feedback prevention
8. Automated SLA deadline breach & escalation engine

---

## 7. Production Deployment Guide

1. **Build Frontend:**
   ```bash
   npm run build
   ```
   Outputs static production assets in `client/dist/` (deployable to Vercel, Netlify, or served via Nginx).
2. **Backend Hosting:**
   Deploy `server/` to Render, Railway, Fly.io, or a VPS with Node 18+, setting `NODE_ENV=production`, a strong `JWT_SECRET`, `CLIENT_URL` pointing to your frontend domain, and a MongoDB Atlas `MONGODB_URI`.
3. **Start Production Server:**
   ```bash
   npm start
   ```
