# Enterprise ERP Portal - Full-Stack Management System

A modern, responsive, role-based ERP web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, **SQL Database (SQLite `dev.db`)**, and **FullCalendar**.

---

## 🌟 Key Features

### 1. Role-Based Access Control (4 Roles)
- **Admin**: Full system access, user management (CRUD, roles, deactivation, password reset), attendance oversight, correction approval/rejection, task delegation, and system audit logs.
- **Coordinator**: Department-level staff visibility, task creation & assignment, self-assign pool publishing, department attendance calendar, task reviews.
- **Employee**: Daily GPS check-in & check-out, personal attendance log, assigned task board, progress submission with notes, self-assign pool access.
- **Intern**: GPS check-in/out, task queue, work submission for review, self-assign pool claiming.

### 2. Geolocation Attendance Management
- **GPS Location Capture**: Browser Geolocation API captures latitude, longitude, and accuracy on check-in and check-out.
- **Server-Side Security**: Timestamps and working duration are calculated strictly on the backend.
- **Late Arrival Detection**: Automatic comparison against configurable company schedule (e.g. 09:00 AM + 15 min grace period).
- **Manual Attendance Corrections**: Dedicated workflow for users to submit missed-clocking requests for Admin approval.

### 3. Interactive FullCalendar Integration
- Month, week, and day grid views.
- Department filtering and status color-coding (Emerald for Present, Amber for Late, Blue for In Progress).
- Detailed session inspection dialog upon clicking calendar entries.

### 4. Task Management & Atomic Self-Assign Pool
- **Dual Views**: Interactive Kanban Board and clean List View.
- **Self-Assign Pool**: Dedicated marketplace where all 4 roles can claim open tasks.
- **Concurrency Protection**: Database atomic transaction (`prisma.$transaction`) guarantees that multiple users cannot claim the same task simultaneously.
- **Release Capability**: Eligible claimants can return tasks back to the pool.
- **Task Collaboration**: Comment threads and immutable activity audit timelines.

---

## 📁 Project Structure

```
erp-portal/
├── prisma/
│   ├── dev.db              # Local SQL Database (SQLite)
│   ├── schema.prisma       # Normalized SQL schema (11 models)
│   └── seed.ts             # Development seed script (Admin, Coord, Employee, Intern)
├── src/
│   ├── app/
│   │   ├── (auth)/         # Login, Register, Verify Email, Forgot/Reset Password
│   │   ├── (dashboard)/    # Dashboard, Attendance, Tasks, Self-Assign, Calendar, Reports, Users, Audit Logs
│   │   ├── api/            # REST API endpoints with RBAC & input validation
│   │   ├── globals.css     # Tailwind styling & FullCalendar customizations
│   │   └── layout.tsx      # Root layout with notification toaster
│   ├── components/
│   │   ├── attendance/     # GPS tracker, calendar, correction dialogs
│   │   ├── layout/         # Dark navy sidebar, live header
│   │   ├── self-assign/    # Self-assignment pool UI
│   │   ├── tasks/          # Kanban board, task cards, create/detail dialogs
│   │   ├── ui/             # Reusable UI primitives (Buttons, Badges, Cards, Inputs, Modals)
│   │   └── users/          # Admin user management tables & dialogs
│   └── lib/
│       ├── auth/           # JWT (jose), Bcrypt hashing, RBAC permissions, session helpers
│       ├── db/             # Prisma client singleton
│       ├── email/          # Email dispatch (SMTP, Resend, and Dev console fallback)
│       ├── services/       # Attendance, Task (atomic transactions), and Audit services
│       └── validations/    # Zod schemas for all forms and endpoints
├── tests/                  # Automated Vitest test suite (16 tests passed)
├── .env                    # Active environment file
└── README.md
```

---

## 🚀 How to Run the App (Step by Step)

Your database is already created and seeded locally at `prisma/dev.db`.

### 1. Start the Development Server
In your PowerShell or Command Prompt:
```powershell
cd "C:\Users\Rudra\OneDrive\Desktop\erp portal"
npm run dev
```

### 2. Open the Portal in Your Browser
Navigate to:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🔑 Ready-to-Use Seeded Logins

| Role | Email | Password | Allowed Capabilities |
|---|---|---|---|
| **Admin** | `admin@enterprise-erp.com` | `AdminPassword123!` | Full ERP control, user management, approve attendance corrections, audit logs |
| **Coordinator** | `coordinator@enterprise-erp.com` | `Password123!` | Department attendance calendar, task assignment, review submitted work |
| **Employee** | `employee@enterprise-erp.com` | `Password123!` | GPS attendance clock in/out, task queue, self-assign pool |
| **Intern** | `intern@enterprise-erp.com` | `Password123!` | GPS attendance clock in/out, task queue, self-assign pool |

---

## 🌐 Exposing via ngrok (When Ready)

1. Start your local server:
   ```powershell
   npm run dev
   ```
2. In a second terminal, start ngrok on port 3000:
   ```powershell
   ngrok http 3000
   ```
3. Copy the forwarding HTTPS address (e.g., `https://xxxx.ngrok-free.app`) and set it in your `.env`:
   ```env
   NEXT_PUBLIC_APP_URL="https://xxxx.ngrok-free.app"
   ```

---

## 🧪 Automated Testing

Run the automated test suite anytime:
```powershell
npm test
```
*(Runs 16 tests covering RBAC permissions, password security, GPS duration calculations, and atomic self-assignment concurrency.)*
