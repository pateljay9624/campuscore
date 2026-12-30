export const SUPABASE_SQL_SCHEMA = `-- CampusCore — Complete PostgreSQL / Supabase Schema with RLS
-- Covers all 10 relational entities, foreign keys, indexes, and Row Level Security.

create extension if not exists "pgcrypto";

-- 1. Universities
create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  state text not null,
  university_code text unique not null,
  created_at timestamptz not null default now()
);

-- 2. Colleges
create table if not exists public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  college_code text unique not null,
  university_id uuid not null references public.universities(id) on delete cascade,
  address text not null,
  admin_email text not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_colleges_university on public.colleges(university_id);

-- 3. Preloaded Students (Bulk CSV/Excel onboarding before signup)
create table if not exists public.preloaded_students (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  enrollment_no text not null,
  full_name text not null,
  email text not null,
  phone text,
  department text not null,
  current_semester int not null check (current_semester between 1 and 12),
  batch_year int not null,
  is_registered boolean not null default false,
  created_at timestamptz not null default now(),
  unique(college_id, enrollment_no)
);
create index if not exists idx_preloaded_enrollment on public.preloaded_students(enrollment_no);
create index if not exists idx_preloaded_dept on public.preloaded_students(college_id, department);

-- 4. Student Profiles (Linked to auth.users after Enrollment ID verification)
create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  enrollment_no text unique not null,
  college_id uuid not null references public.colleges(id) on delete restrict,
  full_name text not null,
  email text not null,
  phone text,
  department text not null,
  semester int not null,
  qr_code_url text not null,
  created_at timestamptz not null default now()
);

-- 5. Multi-Tier Notices
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  sender_role text not null check (sender_role in ('university', 'college', 'department')),
  university_id uuid not null references public.universities(id) on delete cascade,
  college_id uuid references public.colleges(id) on delete cascade,
  department text,
  title text not null,
  content text not null,
  priority text not null default 'normal' check (priority in ('urgent', 'normal')),
  created_at timestamptz not null default now()
);
create index if not exists idx_notices_scope on public.notices(sender_role, college_id, department, created_at desc);

-- 6. Dynamic Events with JSONB Custom Form Builder
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id),
  title text not null,
  description text not null,
  category text not null check (category in ('Technical', 'Cultural', 'Sports', 'Workshop')),
  date_time timestamptz not null,
  venue text not null,
  registration_deadline timestamptz not null,
  max_participants int not null check (max_participants > 0),
  custom_form_fields jsonb not null default '[]'::jsonb,
  banner_image_url text,
  created_at timestamptz not null default now()
);
create index if not exists idx_events_date on public.events(date_time asc);

-- 7. Event Registrations & QR Check-Ins
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  registration_date timestamptz not null default now(),
  custom_responses jsonb not null default '{}'::jsonb,
  ticket_qr_code text unique not null,
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  unique(event_id, student_id)
);
create index if not exists idx_reg_event on public.event_registrations(event_id);

-- 8. Feedback Polls
create table if not exists public.feedback_polls (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- 9. Poll Votes
create table if not exists public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.feedback_polls(id) on delete cascade,
  student_id uuid not null references public.student_profiles(id) on delete cascade,
  selected_option text not null,
  created_at timestamptz not null default now(),
  unique(poll_id, student_id)
);

-- 10. Grievances (Nullable student_id supports anonymous reporting)
create table if not exists public.grievances (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.student_profiles(id) on delete set null,
  college_id uuid not null references public.colleges(id) on delete cascade,
  category text not null,
  message text not null,
  status text not null default 'Submitted' check (status in ('Submitted', 'In Review', 'Resolved')),
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.universities enable row level security;
alter table public.colleges enable row level security;
alter table public.preloaded_students enable row level security;
alter table public.student_profiles enable row level security;
alter table public.notices enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.feedback_polls enable row level security;
alter table public.poll_votes enable row level security;
alter table public.grievances enable row level security;

-- Core RLS Policies
create policy "Public read approved colleges"
  on public.colleges for select using (is_approved = true);

create policy "Students read own profile"
  on public.student_profiles for select using (auth.uid() = id);

create policy "Students update own contact details"
  on public.student_profiles for update using (auth.uid() = id);

create policy "Authenticated users read notices"
  on public.notices for select to authenticated using (true);

create policy "Authenticated users read events"
  on public.events for select to authenticated using (true);

create policy "Students view own event tickets"
  on public.event_registrations for select using (auth.uid() = student_id);

create policy "Students register themselves"
  on public.event_registrations for insert with check (auth.uid() = student_id);

create policy "Students vote once per poll"
  on public.poll_votes for insert with check (auth.uid() = student_id);

create policy "Students submit anonymous or named grievances"
  on public.grievances for insert with check (student_id is null or auth.uid() = student_id);
`;

export const CROSS_PLATFORM_STRUCTURE = `campuscore/
├── public/
│   ├── icon.svg
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── src/
│   ├── components/
│   │   ├── SidebarNav.tsx          # Desktop adaptive shell (Win/macOS/Linux/Web)
│   │   ├── MobileBottomNav.tsx     # Touch-first bottom bar (Android/iOS)
│   │   ├── StudentViews.tsx        # Notices, Events, Auto-Fill Registration, QR Tickets, Digital ID
│   │   ├── UtilitiesView.tsx       # AI Helpdesk, Polls, Anonymous Grievance Box, Clubs
│   │   ├── CollegeAdminViews.tsx   # KPI Analytics, CSV Bulk Import, Form Builder, Attendance Roster
│   │   ├── UniversityAdminViews.tsx# University Broadcasts & College Approvals
│   │   ├── PosterStudio.tsx        # Editable Layered SVG Studio (Nano Banana 3 + DOMPurify)
│   │   ├── PlatformHub.tsx         # SQL Schema, Project Structure & Packaging Commands
│   │   └── PWAInstallButton.tsx    # Install prompt & offline connectivity indicator
│   ├── utils/
│   │   ├── campusLogic.ts          # Pure logic (CSV parser, analytics, validation)
│   │   └── campusLogic.test.ts     # Fast node:test suite
│   ├── data/
│   │   ├── seedData.ts
│   │   └── schemaAndBuild.ts
│   └── types/campus.ts
├── server.ts                       # Express + Gemini Interactions API proxy
└── vite.config.ts                  # VitePWA manifest & Workbox offline cache`;

export const BUILD_COMMANDS = [
  {
    platform: 'Web Progressive App (PWA)',
    artifact: 'dist/ (Installable HTTPS site)',
    command: 'npm run build && npm run start',
    notes: 'Includes service worker, offline cache, and desktop/mobile install manifest.',
  },
  {
    platform: 'Android (.apk / .aab)',
    artifact: 'app-release.apk / app-release.aab',
    command: 'npm run build && npx cap add android && npx cap sync android && npx cap open android',
    notes: 'Wrap via Capacitor 7; compile signed APK or Play Store AAB in Android Studio.',
  },
  {
    platform: 'iOS (.ipa)',
    artifact: 'CampusCore.ipa',
    command: 'npm run build && npx cap add ios && npx cap sync ios && npx cap open ios',
    notes: 'Requires macOS + Xcode; enable camera permission for venue QR check-in.',
  },
  {
    platform: 'Windows (.exe / .msi)',
    artifact: 'CampusCore Setup.exe',
    command: 'npm run build && npx tauri init && npx tauri build --target x86_64-pc-windows-msvc',
    notes: 'Lightweight native desktop binary powered by Tauri 2 + WebView2.',
  },
  {
    platform: 'macOS (.dmg)',
    artifact: 'CampusCore.dmg',
    command: 'npm run build && npx tauri build --target universal-apple-darwin',
    notes: 'Universal Apple Silicon + Intel DMG installer with native notifications.',
  },
  {
    platform: 'Linux (.AppImage / .deb)',
    artifact: 'campuscore.AppImage',
    command: 'npm run build && npx tauri build --bundles appimage,deb',
    notes: 'Distributes cleanly on Ubuntu, Fedora, and Debian desktop environments.',
  },
];
