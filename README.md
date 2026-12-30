# CampusCore — University Events, Notices & Digital ID

**CampusCore** is a responsive, offline-ready multi-college campus management web application built with **React**, **TypeScript**, **Tailwind CSS**, **Vite**, and **Express**. It unifies Students, Faculty Coordinators, and University/College Admins in a single workspace with QR event tickets, offline Digital Student IDs, smart study tools, multi-tier notices, role-based access control (RBAC), and an interactive layered Poster Studio.

---

## Live Demo & Sandbox Routes

| Route | Purpose |
| --- | --- |
| `/` | Public Home Page, Student/Faculty Login, and First-Time Setup |
| `/#admin` | Private standalone University/Owner Admin sign-in |
| `/#dev` | **Developer Explorer** — no-login interactive sandbox for every screen, modal, and preview theme |

---

## Key Features

### Onboarding & Authentication
- **Stage 1 — First-Time Admin Setup:** Initializes the university/college name, code, owner admin account, and password.
- **Stage 2 — Faculty Coordinator Registration:** Pre-loaded Faculty ID/Email lookup auto-fills essential coordinator details automatically.
- **Student / Faculty Login:** Split-panel animated sign-in with three tabs (**Student**, **Faculty**, **Join Faculty**), college selector, show/hide password toggles, and smooth transitions.
- **Private Admin Portal (`/#admin`):** Hidden from the public student/faculty navigation bar for cleaner, safer access.

### Strict Role-Based Password Security
- **Admin & Faculty Only:** Students cannot create, activate, or reset their own passwords (no self-service Activate ID tab).
- **Admin Controls:** Can set or reset any student or faculty password and toggle the **Faculty PW** permission per coordinator.
- **Faculty Controls:** Approved faculty can update their own password, set/reset student passwords (with student roster permission), and reset fellow college faculty passwords when granted **Faculty PW** permission by Admin.
- **Reusable Password Input:** Show/hide eye toggle, live strength meter, and inline confirm-password validation on all password creation and reset forms.
- **Client-Side Hashing:** Passwords are hashed with a per-user random salt using SHA-256 via the Web Crypto API.

### Student Portal
- **Notice Board:** Personalized welcome banner, quick-access cards, next-event countdown with `.ics` calendar export, search, category/tier filters, **Urgent** & **Saved** (bookmarked) filters, Copy Text, and Mark All Read.
- **Campus Events:** Search, category filters, sorting (date, title, seats left), live capacity progress bars, bookmarks, `.ics` export, and custom dynamic registration forms.
- **My Tickets & Certificates:** QR venue passes, pass-code copy button, `.ics` export, print support, **tap-to-expand high-contrast QR scan modal**, and printable participation certificates.
- **Digital Student ID Card:** Offline-ready student ID with enrollment/roll info, department, blood group, guardian phone, copyable enrollment ID, lookup modal, and tap-to-expand QR gate scan view.
- **Student Toolkit & Utilities:**
  - **Study Tools:** Attendance tracker (target percentage + skip/attend guidance), SGPA/GPA calculator, and assignment/task checklist persisted per student.
  - **Helpdesk Q&A:** Campus FAQ search with one-tap Quick-Ask prompt chips.
  - **Campus Polls:** Live interactive voting with percentage bars.
  - **Grievance Desk:** Categorized submissions with optional anonymity, search, and status filter pills.
  - **Campus Clubs Directory:** Browse clubs, meeting info, and join interest toggles.

### Faculty Coordinator Portal
- **Coordinator Desk:** Live RBAC permission matrix (7 Admin-managed badges), self-password change, optional fellow-faculty password reset (when granted **Faculty PW**), and shortcut to student password resets.
- **Students & Logins:** Login analytics KPIs, add student essential info (auto-fills on login), login tracker table, password status badges (`Set` / `Needs PW`), and per-student **Set PW / Reset PW** modal.
- **Share Info Hub:** Publish notices, briefs, schedules, and study resources to students.
- **College Info (Private):** Submit confidential college details visible only to University Admin.
- **Coordinate Events & QR Attendance Check-In:** Create college-scoped events and verify ticket QR codes/enrollment IDs live at the venue.

### University & College Admin Portal
- **Admin Dashboard:** University-wide KPIs, department-wise participation, and campus network snapshot.
- **Affiliated Colleges Registry:** Manage colleges and review private faculty College Info submissions.
- **Student Onboarding & CSV Import:** Single-student form, bulk CSV upload with validation, searchable roster, and Admin password reset modal.
- **Faculty & Access Management:** Pre-load faculty essential info, add/approve coordinators, reset faculty passwords, and configure 7 granular permissions:
  `Share Info`, `Students & Logins`, `College Info`, `Events`, `Check-In`, `Student Page`, and `Faculty PW`.
- **Event & Custom Form Builder:** Build campus events with custom dynamic registration fields and Poster Studio artwork.
- **Multi-Tier Notice Publisher:** Target University, College, or Department audiences with pinning and urgency flags.
- **Shared Info Hub, Live Attendance Tracker, Student Page Editor & Admin Settings.**

### Shared Creative, PWA & Developer Tools
- **Editable Layered Poster Studio:** Design SVG event posters with layer visibility, z-ordering, colors, text editing, PNG/SVG download, and one-click attach to events.
- **Schema & Builds Hub:** Database schema documentation, project structure guide, and copyable build commands.
- **PWA & Offline Support:** Installable web app (`vite-plugin-pwa`), offline status banner, and local JSON backup export/restore.
- **Developer Explorer (`/#dev`):** Searchable sandbox covering all 29 views and modals with isolated in-memory state, **Reset Sandbox**, and 6 preview-only color themes (keeping the live app in its original **Indigo & Teal** theme).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `qrcode.react`, `dompurify`
- **Build & Tooling:** Vite 8, `vite-plugin-pwa`, `tsx`, `esbuild`
- **Backend Server:** Express (`server.ts`)
- **Testing:** Node built-in test runner (`node:test` via `tsx`)

---

## Project Structure

```text
.
├── index.html
├── metadata.json
├── package.json
├── server.ts
├── tsconfig.json
├── vite.config.ts
├── .env.example
├── public/
│   ├── icon.svg
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── components/
    │   ├── AdminManagementViews.tsx
    │   ├── CollegeAdminViews.tsx
    │   ├── DevComponentExplorer.tsx
    │   ├── EventRegistrationModal.tsx
    │   ├── FacultyViews.tsx
    │   ├── LandingAndAuth.tsx
    │   ├── NavigationShell.tsx
    │   ├── PWAInstallButton.tsx
    │   ├── PasswordInput.tsx
    │   ├── PlatformHub.tsx
    │   ├── PosterStudio.tsx
    │   ├── StudentStudyTools.tsx
    │   ├── StudentViews.tsx
    │   ├── TicketAndIdViews.tsx
    │   ├── UniversityAdminViews.tsx
    │   └── UtilitiesView.tsx
    ├── data/
    │   ├── schemaAndBuild.ts
    │   └── seedData.ts
    ├── hooks/
    │   └── usePWAInstall.ts
    ├── types/
    │   └── campus.ts
    └── utils/
        ├── campusLogic.ts
        └── campusLogic.test.ts
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in values if deploying with backend environment configuration:
```bash
cp .env.example .env
```

Variables in `.env.example`:
- `GEMINI_API_KEY` — Optional runtime API key (keep private; never commit real secrets).
- `APP_URL` — Hosted application URL.

### 3. Run Development Server
```bash
npm run dev
```
The app runs on `http://localhost:3000`.

### 4. Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server (`tsx server.ts`) |
| `npm run build` | Build production bundle (`vite build`) |
| `npm start` | Run production server (`node server.ts`) |
| `npm run preview` | Preview built frontend (`vite preview`) |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npx tsx --test src/utils/campusLogic.test.ts` | Run unit tests for RBAC, logic, validation & calculators |
| `npm run clean` | Remove build artifacts |

---

## Demo Account Reference

The app ships with sample seed data so you can explore immediately (including a no-login sandbox at `/#dev`):
- **Demo Student:** `EN2026CS042` / `Campus@2026` (select *Westbridge Institute of Technology*)

---

## License

Apache-2.0
