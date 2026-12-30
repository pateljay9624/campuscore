import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarPlus,
  Check,
  Code2,
  Compass,
  CreditCard,
  Download,
  GraduationCap,
  Home,
  LayoutDashboard,
  Layers,
  Lock,
  Megaphone,
  Menu,
  Moon,
  Palette,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Sun,
  Terminal,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { createInitialSeedState } from '../data/seedData';
import type {
  AdminAccount,
  CampusEvent,
  CampusState,
  College,
  CollegeInfoEntry,
  EventRegistration,
  FacultyMember,
  FacultyPermissions,
  Grievance,
  Notice,
  PreloadedFaculty,
  PreloadedStudent,
  SharedResource,
  StudentPageConfig,
} from '../types/campus';
import { formatDateTimeDMY, generateTicketCode } from '../utils/campusLogic';
import { LandingAndAuth } from './LandingAndAuth';
import { EventDiscoveryView, NoticeBoardView } from './StudentViews';
import { DigitalIdCardView, MyTicketsView } from './TicketAndIdViews';
import { UtilitiesView } from './UtilitiesView';
import {
  AdminDashboardView,
  AttendanceTrackerView,
  EventBuilderView,
  NoticePublisherView,
  StudentOnboardingView,
} from './CollegeAdminViews';
import { AffiliatedCollegesView } from './UniversityAdminViews';
import {
  FacultyCollegeInfoSubmitView,
  FacultyOverviewView,
  FacultyStudentRosterAndLoginsView,
  ShareInfoHubView,
} from './FacultyViews';
import {
  AdminSettingsView,
  FacultyManagementView,
  StudentPageEditorView,
} from './AdminManagementViews';
import { PosterStudio } from './PosterStudio';
import { PlatformHubView } from './PlatformHub';
import { DownloadCenterModal } from './PWAInstallButton';
import { EventRegistrationModal } from './EventRegistrationModal';

type DevViewId =
  | 'stage1_admin'
  | 'stage2_faculty'
  | 'public_home'
  | 'public_login'
  | 'private_admin_login'
  | 'stu_home'
  | 'stu_events'
  | 'stu_tickets'
  | 'stu_id'
  | 'stu_utilities'
  | 'fac_home'
  | 'fac_students'
  | 'fac_share'
  | 'fac_college_info'
  | 'fac_events'
  | 'fac_attendance'
  | 'adm_dashboard'
  | 'adm_colleges'
  | 'adm_students'
  | 'adm_faculty'
  | 'adm_events'
  | 'adm_notices'
  | 'adm_shared'
  | 'adm_attendance'
  | 'adm_student_editor'
  | 'adm_settings'
  | 'tool_studio'
  | 'tool_platform'
  | 'tool_download_modal';

type DevGroup =
  | 'Onboarding & Public'
  | 'Student Portal'
  | 'Faculty Portal'
  | 'Admin Portal'
  | 'Tools & Modals';

interface DevCatalogItem {
  id: DevViewId;
  label: string;
  group: DevGroup;
  icon: React.FC<{ className?: string }>;
  note: string;
}

const DEV_CATALOG: DevCatalogItem[] = [
  // Onboarding & Public
  { id: 'stage1_admin', label: 'Stage 1: Admin Setup', group: 'Onboarding & Public', icon: Lock, note: 'Initial University Admin setup screen' },
  { id: 'stage2_faculty', label: 'Stage 2: Faculty Setup', group: 'Onboarding & Public', icon: UserPlus, note: 'Faculty registration with auto-fill' },
  { id: 'public_home', label: 'Public Home Page', group: 'Onboarding & Public', icon: Compass, note: 'Student & Faculty entry (Admin hidden)' },
  { id: 'public_login', label: 'Student / Faculty Login', group: 'Onboarding & Public', icon: GraduationCap, note: 'Student, Faculty & Join Faculty sign-in screen' },
  { id: 'private_admin_login', label: 'Private Admin Login', group: 'Onboarding & Public', icon: Lock, note: 'Standalone /#admin sign-in screen' },

  // Student Portal
  { id: 'stu_home', label: 'Notice Board', group: 'Student Portal', icon: Home, note: 'Student home feed & announcements' },
  { id: 'stu_events', label: 'Campus Events', group: 'Student Portal', icon: CalendarPlus, note: 'Event discovery & registration modal' },
  { id: 'stu_tickets', label: 'My Tickets', group: 'Student Portal', icon: Ticket, note: 'QR tickets & participation certificates' },
  { id: 'stu_id', label: 'Digital Student ID', group: 'Student Portal', icon: CreditCard, note: 'Offline-ready student ID card' },
  { id: 'stu_utilities', label: 'Student Utilities', group: 'Student Portal', icon: Compass, note: 'Polls, grievances & campus clubs' },

  // Faculty Portal
  { id: 'fac_home', label: 'Coordinator Desk', group: 'Faculty Portal', icon: LayoutDashboard, note: 'Faculty overview & permission badges' },
  { id: 'fac_students', label: 'Students & Logins', group: 'Faculty Portal', icon: Users, note: 'Add essential info & login tracker' },
  { id: 'fac_share', label: 'Share Info', group: 'Faculty Portal', icon: Share2, note: 'Study materials & quick notices' },
  { id: 'fac_college_info', label: 'College Info (Private)', group: 'Faculty Portal', icon: Building2, note: 'Private submission to Admin only' },
  { id: 'fac_events', label: 'Coordinate Events', group: 'Faculty Portal', icon: CalendarPlus, note: 'Faculty event builder view' },
  { id: 'fac_attendance', label: 'Attendance Check-In', group: 'Faculty Portal', icon: QrCode, note: 'QR scanner & manual check-in' },

  // Admin Portal
  { id: 'adm_dashboard', label: 'Admin Dashboard', group: 'Admin Portal', icon: LayoutDashboard, note: 'Live analytics & cohort participation' },
  { id: 'adm_colleges', label: 'Affiliated Colleges', group: 'Admin Portal', icon: Building2, note: 'Colleges & Admin-only info directory' },
  { id: 'adm_students', label: 'Student Onboarding', group: 'Admin Portal', icon: UserCheck, note: 'Roster directory & CSV import' },
  { id: 'adm_faculty', label: 'Faculty & Access', group: 'Admin Portal', icon: Users, note: 'Pre-load faculty & RBAC permissions' },
  { id: 'adm_events', label: 'Event & Form Builder', group: 'Admin Portal', icon: CalendarPlus, note: 'Create campus events & custom forms' },
  { id: 'adm_notices', label: 'Notice Publisher', group: 'Admin Portal', icon: Megaphone, note: 'Multi-tier notice publishing' },
  { id: 'adm_shared', label: 'Shared Info Hub', group: 'Admin Portal', icon: Share2, note: 'Manage shared faculty/admin resources' },
  { id: 'adm_attendance', label: 'Live Attendance', group: 'Admin Portal', icon: QrCode, note: 'Venue check-in analytics & scan' },
  { id: 'adm_student_editor', label: 'Student Page Editor', group: 'Admin Portal', icon: SlidersHorizontal, note: 'Customize student portal layout' },
  { id: 'adm_settings', label: 'Admin Settings', group: 'Admin Portal', icon: Settings, note: 'Account summary & reset control' },

  // Tools & Modals
  { id: 'tool_studio', label: 'Poster Studio', group: 'Tools & Modals', icon: Layers, note: 'Editable layered SVG poster studio' },
  { id: 'tool_platform', label: 'Schema & Builds', group: 'Tools & Modals', icon: Terminal, note: 'Database schema & build structure' },
  { id: 'tool_download_modal', label: 'Download & Stay Modal', group: 'Tools & Modals', icon: Download, note: 'In-website install & backup modal' },
];

const DEV_GROUPS: DevGroup[] = [
  'Onboarding & Public',
  'Student Portal',
  'Faculty Portal',
  'Admin Portal',
  'Tools & Modals',
];

function buildDevSandboxState(): CampusState {
  const seed = createInitialSeedState();
  const sampleAdmin: AdminAccount = {
    id: 'dev-admin-1',
    full_name: 'Dr. Kavita Sharma (Preview)',
    email: 'admin-preview@campuscore.local',
    university_name: 'Pacific State University',
    university_code: 'PSU-CA-01',
    university_state: 'California',
    college_name: 'Westbridge Institute of Technology',
    college_code: 'WIT-104',
    password_salt: '',
    password_hash: '',
    registered_at: new Date().toISOString(),
  };

  const sampleFaculty: FacultyMember = {
    id: 'dev-fac-1',
    faculty_code: 'FAC-2027-01',
    college_id: seed.colleges[0].id,
    full_name: 'Dr. Priya Nair (Preview)',
    email: 'priya.nair@westbridge.edu',
    phone: '+1-555-0244',
    department: 'Computer Science',
    designation: 'Associate Professor',
    office_location: 'Building C · Room 204',
    employee_id: 'EMP-WIT-101',
    coordinator_role: 'Event Coordinator',
    is_approved: true,
    permissions: {
      canShareInfo: true,
      canCoordinateEvents: true,
      canCheckIn: true,
      canEditStudentPage: true,
      canAddCollegeInfo: true,
      canManageStudents: true,
    },
    password_salt: '',
    password_hash: '',
    created_at: new Date().toISOString(),
  };

  const sampleCollegeInfo: CollegeInfoEntry[] = [
    {
      id: 'dev-ci-1',
      college_id: seed.colleges[0].id,
      title: 'CS Robotics Lab Upgrade (Sandbox)',
      category: 'Facilities',
      details: 'Upgraded 24 autonomous robotics benches with local compute nodes for the Spring 2027 cohort.',
      contact_or_location: 'Innovation Wing, Lab 302',
      added_by_id: sampleFaculty.id,
      added_by_name: sampleFaculty.full_name,
      added_by_role: 'faculty',
      added_by_code: sampleFaculty.faculty_code,
      created_at: new Date().toISOString(),
    },
    {
      id: 'dev-ci-2',
      college_id: seed.colleges[1].id,
      title: 'Accreditation Renewal Dossier',
      category: 'Accreditation',
      details: 'Completed internal audit and lab compliance checklists ahead of the Spring review visit.',
      contact_or_location: 'Admin Block A · Office 102',
      added_by_id: sampleAdmin.id,
      added_by_name: sampleAdmin.full_name,
      added_by_role: 'admin',
      created_at: new Date(Date.now() - 86_400_000).toISOString(),
    },
  ];

  // Strip password hashes/salts in sandbox copy so zero auth secrets exist in dev explorer
  const sanitizedStudents = seed.preloadedStudents.map(({ password_hash: _h, password_salt: _s, ...s }) => s);

  return {
    ...seed,
    adminAccount: sampleAdmin,
    facultyMembers: [sampleFaculty],
    preloadedStudents: sanitizedStudents,
    collegeInfoEntries: sampleCollegeInfo,
  };
}

interface DevComponentExplorerProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onExitDevMode: () => void;
}

export const DevComponentExplorer: React.FC<DevComponentExplorerProps> = ({
  isDark,
  onToggleTheme,
  onExitDevMode,
}) => {
  const [state, setState] = useState<CampusState>(() => buildDevSandboxState());
  const [activeView, setActiveView] = useState<DevViewId>('adm_dashboard');
  const [query, setQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [devTheme, setDevTheme] = useState<string>('original');
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [registeringEvent, setRegisteringEvent] = useState<CampusEvent | null>(null);

  const DEV_THEMES = [
    { id: 'original', name: 'Original (Indigo & Teal)', desc: 'Default live app theme', primary: '#4338ca', accent: '#0d9488' },
    { id: 'royal-saffron', name: 'Royal Blue & Saffron', desc: 'Classic engineering university', primary: '#005294', accent: '#f26522' },
    { id: 'emerald-gold', name: 'Emerald & Gold', desc: 'Heritage & science campus', primary: '#047857', accent: '#d97706' },
    { id: 'burgundy-slate', name: 'Burgundy & Slate', desc: 'Prestigious academic style', primary: '#881337', accent: '#475569' },
    { id: 'teal-cobalt', name: 'Cobalt & Deep Teal', desc: 'Modern research & tech', primary: '#1d4ed8', accent: '#0f766e' },
    { id: 'plum-copper', name: 'Plum & Copper', desc: 'Design & innovation campus', primary: '#6d28d9', accent: '#ea580c' },
  ];
  const activeDevTheme = DEV_THEMES.find((t) => t.id === devTheme) ?? DEV_THEMES[0];

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const resetSandbox = () => {
    setState(buildDevSandboxState());
    notify('Developer sandbox reset to clean sample data.');
  };

  const activeItem = DEV_CATALOG.find((c) => c.id === activeView) ?? DEV_CATALOG[0];
  const activeCollege = state.colleges[0];
  const activeUniversity = state.universities[0];
  const activeFaculty = state.facultyMembers[0];

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DEV_CATALOG;
    return DEV_CATALOG.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSandboxDownloadBackup = () => {
    const safe = {
      app: 'CampusCore (Developer Sandbox)',
      exported_at: new Date().toISOString(),
      colleges: state.colleges,
      events: state.events.map(({ poster_svg: _svg, ...ev }) => ev),
      notices: state.notices,
      sharedResources: state.sharedResources,
      collegeInfoEntries: state.collegeInfoEntries,
      students: state.preloadedStudents,
    };
    const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CampusCore_dev_sandbox_snapshot.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Sandbox snapshot downloaded (.json).');
  };

  const handleImportStudents = (records: PreloadedStudent[]) => {
    setState((prev) => ({
      ...prev,
      preloadedStudents: [...records, ...prev.preloadedStudents],
    }));
    notify(`Added ${records.length} student record(s) in sandbox.`);
  };

  const handleAddPreloadedFaculty = (entry: PreloadedFaculty) => {
    setState((prev) => ({
      ...prev,
      preloadedFaculty: [entry, ...prev.preloadedFaculty],
    }));
    notify(`Pre-loaded ${entry.full_name} in sandbox.`);
  };

  const handleAddCollegeInfo = (entry: CollegeInfoEntry) => {
    setState((prev) => ({
      ...prev,
      collegeInfoEntries: [entry, ...prev.collegeInfoEntries],
    }));
    notify(`Saved college info record (${formatDateTimeDMY(entry.created_at)}) in sandbox.`);
  };

  const handleShareResource = (res: SharedResource) => {
    setState((prev) => ({
      ...prev,
      sharedResources: [res, ...prev.sharedResources],
    }));
    notify(`Shared "${res.title}" in sandbox.`);
  };

  const handlePublishNotice = (notice: Notice) => {
    setState((prev) => ({
      ...prev,
      notices: [notice, ...prev.notices],
    }));
    notify(`Published notice "${notice.title}" in sandbox.`);
  };

  const handleCreateEvent = (ev: CampusEvent) => {
    setState((prev) => ({
      ...prev,
      events: [ev, ...prev.events],
    }));
    notify(`Created event "${ev.title}" in sandbox.`);
  };

  const handleRegisterCollege = (col: College) => {
    setState((prev) => ({
      ...prev,
      colleges: [...prev.colleges, col],
    }));
    notify(`Registered "${col.name}" in sandbox.`);
  };

  const handleUpdatePermissions = (facultyId: string, patch: Partial<FacultyPermissions>) => {
    setState((prev) => ({
      ...prev,
      facultyMembers: prev.facultyMembers.map((f) =>
        f.id === facultyId ? { ...f, permissions: { ...f.permissions, ...patch } } : f
      ),
    }));
    notify('Updated faculty permissions in sandbox.');
  };

  const handleConfirmRegistration = (payload: {
    eventId: string;
    teamName?: string;
    teamSize: number;
    responses: Record<string, string | boolean>;
  }) => {
    const ticketCode = generateTicketCode(payload.eventId, state.activeStudent.enrollment_no);
    const reg: EventRegistration = {
      id: `dev-reg-${Date.now()}`,
      event_id: payload.eventId,
      student_id: state.activeStudent.id,
      enrollment_no: state.activeStudent.enrollment_no,
      student_name: state.activeStudent.full_name,
      department: state.activeStudent.department,
      registration_date: new Date().toISOString(),
      team_name: payload.teamName,
      team_size: payload.teamSize,
      custom_responses: payload.responses,
      ticket_qr_code: ticketCode,
      checked_in: false,
      checked_in_at: null,
      certificate_issued: false,
    };
    setState((prev) => ({ ...prev, registrations: [reg, ...prev.registrations] }));
    setRegisteringEvent(null);
    notify(`Registered in sandbox! Ticket: ${ticketCode}`);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 dark:border-white/20 flex items-center justify-center shrink-0">
              <Code2 className="h-4 w-4 text-teal-600" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                Dev Explorer
              </p>
              <p className="text-[11px] text-teal-700 dark:text-teal-300 font-medium truncate">
                No Login Required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close component list"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find component…"
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {DEV_GROUPS.map((group) => {
          const items = filteredCatalog.filter((i) => i.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="space-y-1">
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group} ({items.length})
              </p>
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button
          type="button"
          onClick={resetSandbox}
          className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Sandbox</span>
        </button>
        <button
          type="button"
          onClick={onExitDevMode}
          className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Exit to Live App</span>
        </button>
      </div>
    </div>
  );

  const renderActiveComponent = () => {
    switch (activeView) {
      case 'stage1_admin':
        return (
          <LandingAndAuth
            mode="landing"
            onModeChange={() => notify('Sandbox: switch views using the Dev Explorer sidebar.')}
            adminAccount={null}
            students={state.preloadedStudents}
            preloadedFaculty={state.preloadedFaculty}
            facultyMembers={[]}
            events={state.events}
            notices={state.notices}
            colleges={state.colleges}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onCompleteAdminSetup={() => notify('Sandbox preview only — Stage 1 submission simulated.')}
            onLoginSuccess={() => notify('Sandbox preview only — use sidebar to inspect portals.')}
            onActivateStudentPassword={() => notify('Sandbox: password update simulated.')}
            onRegisterFaculty={() => notify('Sandbox: faculty registration simulated.')}
          />
        );
      case 'stage2_faculty':
        return (
          <LandingAndAuth
            mode="landing"
            onModeChange={() => notify('Sandbox: switch views using the Dev Explorer sidebar.')}
            adminAccount={state.adminAccount}
            students={state.preloadedStudents}
            preloadedFaculty={state.preloadedFaculty}
            facultyMembers={[]}
            events={state.events}
            notices={state.notices}
            colleges={state.colleges}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onCompleteAdminSetup={() => {}}
            onLoginSuccess={() => notify('Sandbox preview only — use sidebar to inspect portals.')}
            onActivateStudentPassword={() => {}}
            onRegisterFaculty={(fac) => {
              setState((prev) => ({ ...prev, facultyMembers: [fac, ...prev.facultyMembers] }));
              notify(`Sandbox: registered ${fac.full_name}.`);
            }}
          />
        );
      case 'public_home':
        return (
          <LandingAndAuth
            mode="landing"
            onModeChange={() => notify('Sandbox: switch views using the Dev Explorer sidebar.')}
            adminAccount={state.adminAccount}
            students={state.preloadedStudents}
            preloadedFaculty={state.preloadedFaculty}
            facultyMembers={state.facultyMembers}
            events={state.events}
            notices={state.notices}
            colleges={state.colleges}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onCompleteAdminSetup={() => {}}
            onLoginSuccess={() => {}}
            onActivateStudentPassword={() => {}}
            onRegisterFaculty={() => {}}
          />
        );
      case 'public_login':
        return (
          <LandingAndAuth
            mode="login"
            onModeChange={() => notify('Sandbox: switch views using the Dev Explorer sidebar.')}
            adminAccount={state.adminAccount}
            students={state.preloadedStudents}
            preloadedFaculty={state.preloadedFaculty}
            facultyMembers={state.facultyMembers}
            events={state.events}
            notices={state.notices}
            colleges={state.colleges}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onCompleteAdminSetup={() => {}}
            onLoginSuccess={() => notify('Sandbox: login verified (no credentials needed in explorer).')}
            onActivateStudentPassword={() => {}}
            onRegisterFaculty={() => {}}
          />
        );
      case 'private_admin_login':
        return (
          <LandingAndAuth
            mode="admin_private"
            onModeChange={() => notify('Sandbox: switch views using the Dev Explorer sidebar.')}
            adminAccount={state.adminAccount}
            students={state.preloadedStudents}
            preloadedFaculty={state.preloadedFaculty}
            facultyMembers={state.facultyMembers}
            events={state.events}
            notices={state.notices}
            colleges={state.colleges}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onCompleteAdminSetup={() => {}}
            onLoginSuccess={() => notify('Sandbox: use sidebar to open any Admin component.')}
            onActivateStudentPassword={() => {}}
            onRegisterFaculty={() => {}}
          />
        );
      case 'stu_home':
        return (
          <NoticeBoardView
            notices={state.notices}
            student={state.activeStudent}
            collegeName={activeCollege.name}
            events={state.events}
            registrations={state.registrations}
            sharedResources={state.sharedResources}
            studentPageConfig={state.studentPageConfig}
            onMarkRead={(id) => {
              setState((prev) => ({
                ...prev,
                notices: prev.notices.map((n) =>
                  n.id === id && !n.read_by.includes(prev.activeStudent.id)
                    ? { ...n, read_by: [...n.read_by, prev.activeStudent.id] }
                    : n
                ),
              }));
            }}
            onMarkAllRead={() => {
              setState((prev) => ({
                ...prev,
                notices: prev.notices.map((n) =>
                  n.read_by.includes(prev.activeStudent.id)
                    ? n
                    : { ...n, read_by: [...n.read_by, prev.activeStudent.id] }
                ),
              }));
              notify('All notices marked as read.');
            }}
            onJumpToEvents={() => setActiveView('stu_events')}
            onJumpToId={() => setActiveView('stu_id')}
            onJumpToTickets={() => setActiveView('stu_tickets')}
            onJumpToUtilities={() => setActiveView('stu_utilities')}
          />
        );
      case 'stu_events':
        return (
          <EventDiscoveryView
            events={state.events}
            registrations={state.registrations}
            student={state.activeStudent}
            onSelectRegister={(ev) => setRegisteringEvent(ev)}
          />
        );
      case 'stu_tickets':
        return (
          <MyTicketsView
            student={state.activeStudent}
            events={state.events}
            registrations={state.registrations}
            onBrowseEvents={() => setActiveView('stu_events')}
          />
        );
      case 'stu_id':
        return (
          <DigitalIdCardView
            student={state.activeStudent}
            college={activeCollege}
            onOpenLookup={() => notify('Sandbox: student lookup disabled in preview mode.')}
          />
        );
      case 'stu_utilities':
        return (
          <UtilitiesView
            student={state.activeStudent}
            notices={state.notices}
            events={state.events}
            polls={state.polls}
            pollVotes={state.pollVotes}
            grievances={state.grievances}
            clubs={state.clubs}
            onVotePoll={(pollId, opt) => {
              setState((prev) => ({
                ...prev,
                pollVotes: [
                  ...prev.pollVotes.filter((v) => !(v.poll_id === pollId && v.student_id === prev.activeStudent.id)),
                  { id: `dev-v-${Date.now()}`, poll_id: pollId, student_id: prev.activeStudent.id, selected_option: opt, created_at: new Date().toISOString() },
                ],
              }));
              notify('Poll vote saved in sandbox.');
            }}
            onSubmitGrievance={(category, message, isAnonymous) => {
              const g: Grievance = {
                id: `dev-grv-${Date.now()}`,
                student_id: isAnonymous ? null : state.activeStudent.id,
                student_label: isAnonymous ? 'Anonymous Student' : state.activeStudent.full_name,
                college_id: activeCollege.id,
                category,
                message,
                status: 'Submitted',
                is_anonymous: isAnonymous,
                created_at: new Date().toISOString(),
              };
              setState((prev) => ({ ...prev, grievances: [g, ...prev.grievances] }));
              notify('Grievance submitted in sandbox.');
            }}
            onToggleClub={(clubId) => {
              setState((prev) => ({
                ...prev,
                clubs: prev.clubs.map((c) => (c.id === clubId ? { ...c, joined: !c.joined } : c)),
              }));
            }}
          />
        );
      case 'fac_home':
        return (
          <FacultyOverviewView
            faculty={activeFaculty}
            college={activeCollege}
            events={state.events}
            notices={state.notices}
            sharedResources={state.sharedResources}
            students={state.preloadedStudents}
            studentPageConfig={state.studentPageConfig}
            facultyMembers={state.facultyMembers}
            onResetFacultyPassword={(facId, salt, hash) => {
              setState((prev) => ({
                ...prev,
                facultyMembers: prev.facultyMembers.map((f) =>
                  f.id === facId ? { ...f, password_salt: salt, password_hash: hash } : f
                ),
              }));
              notify('Sandbox: faculty password updated.');
            }}
            onNavigate={(target) => {
              const map: Record<string, DevViewId> = {
                faculty_students: 'fac_students',
                faculty_share: 'fac_share',
                faculty_college_info: 'fac_college_info',
                faculty_events: 'fac_events',
                faculty_attendance: 'fac_attendance',
                student_page_editor: 'adm_student_editor',
              };
              if (map[target]) setActiveView(map[target]);
            }}
          />
        );
      case 'fac_students':
        return (
          <FacultyStudentRosterAndLoginsView
            faculty={activeFaculty}
            colleges={state.colleges}
            students={state.preloadedStudents}
            loginEvents={state.studentLoginEvents}
            onAddStudent={(stu) => handleImportStudents([stu])}
            onResetStudentPassword={(stuId, salt, hash) => {
              setState((prev) => ({
                ...prev,
                preloadedStudents: prev.preloadedStudents.map((s) =>
                  s.id === stuId
                    ? { ...s, is_registered: true, password_salt: salt, password_hash: hash }
                    : s
                ),
              }));
              notify('Sandbox: student password updated.');
            }}
          />
        );
      case 'fac_share':
        return (
          <ShareInfoHubView
            resources={state.sharedResources}
            colleges={state.colleges}
            defaultCollegeId={activeFaculty.college_id}
            authorName={activeFaculty.full_name}
            authorRole="faculty"
            defaultDepartment={activeFaculty.department}
            onShareResource={handleShareResource}
            onDeleteResource={(id) =>
              setState((prev) => ({ ...prev, sharedResources: prev.sharedResources.filter((r) => r.id !== id) }))
            }
            onPublishQuickNotice={handlePublishNotice}
          />
        );
      case 'fac_college_info':
        return (
          <FacultyCollegeInfoSubmitView
            faculty={activeFaculty}
            colleges={state.colleges}
            onSubmitCollegeInfo={handleAddCollegeInfo}
          />
        );
      case 'fac_events':
        return (
          <EventBuilderView
            events={state.events}
            collegeId={activeFaculty.college_id}
            onCreateEvent={handleCreateEvent}
          />
        );
      case 'fac_attendance':
        return (
          <AttendanceTrackerView
            events={state.events}
            registrations={state.registrations}
            onToggleCheckIn={(id) => {
              setState((prev) => ({
                ...prev,
                registrations: prev.registrations.map((r) =>
                  r.id === id ? { ...r, checked_in: !r.checked_in, checked_in_at: !r.checked_in ? new Date().toISOString() : null } : r
                ),
              }));
            }}
            onScanTicketCode={(code) => {
              const hit = state.registrations.find((r) => r.ticket_qr_code.toLowerCase() === code.trim().toLowerCase());
              if (!hit) return { ok: false, message: 'Ticket code not found in sandbox.' };
              return { ok: true, message: `Verified ${hit.student_name} (${hit.enrollment_no}) in sandbox.` };
            }}
          />
        );
      case 'adm_dashboard':
        return (
          <AdminDashboardView
            students={state.preloadedStudents}
            events={state.events}
            registrations={state.registrations}
            notices={state.notices}
            onQuickNavigate={(target) => {
              if (target === 'students') setActiveView('adm_students');
              if (target === 'events_admin') setActiveView('adm_events');
              if (target === 'attendance') setActiveView('adm_attendance');
            }}
          />
        );
      case 'adm_colleges':
        return (
          <AffiliatedCollegesView
            colleges={state.colleges}
            universityId={activeUniversity.id}
            collegeInfoEntries={state.collegeInfoEntries}
            adminId={state.adminAccount?.id ?? 'dev-admin-1'}
            adminName={state.adminAccount?.full_name ?? 'Admin'}
            onToggleApprove={(id) =>
              setState((prev) => ({
                ...prev,
                colleges: prev.colleges.map((c) => (c.id === id ? { ...c, is_approved: !c.is_approved } : c)),
              }))
            }
            onRegisterCollege={handleRegisterCollege}
            onAddCollegeInfo={handleAddCollegeInfo}
            onDeleteCollegeInfo={(id) =>
              setState((prev) => ({ ...prev, collegeInfoEntries: prev.collegeInfoEntries.filter((e) => e.id !== id) }))
            }
          />
        );
      case 'adm_students':
        return (
          <StudentOnboardingView
            students={state.preloadedStudents}
            collegeId={activeCollege.id}
            colleges={state.colleges}
            onImportStudents={handleImportStudents}
            onResetStudentPassword={() => notify('Sandbox: password reset simulated.')}
          />
        );
      case 'adm_faculty':
        return (
          <FacultyManagementView
            facultyMembers={state.facultyMembers}
            preloadedFaculty={state.preloadedFaculty}
            colleges={state.colleges}
            adminName={state.adminAccount?.full_name ?? 'Admin'}
            onAddPreloadedFaculty={handleAddPreloadedFaculty}
            onDeletePreloadedFaculty={(id) =>
              setState((prev) => ({ ...prev, preloadedFaculty: prev.preloadedFaculty.filter((f) => f.id !== id) }))
            }
            onAddFaculty={(fac) => {
              setState((prev) => ({ ...prev, facultyMembers: [fac, ...prev.facultyMembers] }));
              notify(`Added ${fac.full_name} in sandbox.`);
            }}
            onToggleApprove={(id) =>
              setState((prev) => ({
                ...prev,
                facultyMembers: prev.facultyMembers.map((f) => (f.id === id ? { ...f, is_approved: !f.is_approved } : f)),
              }))
            }
            onUpdatePermissions={handleUpdatePermissions}
            onDeleteFaculty={(id) =>
              setState((prev) => ({ ...prev, facultyMembers: prev.facultyMembers.filter((f) => f.id !== id) }))
            }
            onResetPassword={() => notify('Sandbox: faculty password reset simulated.')}
          />
        );
      case 'adm_events':
        return (
          <EventBuilderView
            events={state.events}
            collegeId={activeCollege.id}
            onCreateEvent={handleCreateEvent}
          />
        );
      case 'adm_notices':
        return (
          <NoticePublisherView
            notices={state.notices}
            senderRole="college"
            collegeId={activeCollege.id}
            authorName="Dr. Kavita Sharma (Sandbox Admin)"
            onPublishNotice={handlePublishNotice}
          />
        );
      case 'adm_shared':
        return (
          <ShareInfoHubView
            resources={state.sharedResources}
            colleges={state.colleges}
            defaultCollegeId={activeCollege.id}
            authorName="Dr. Kavita Sharma"
            authorRole="admin"
            onShareResource={handleShareResource}
            onDeleteResource={(id) =>
              setState((prev) => ({ ...prev, sharedResources: prev.sharedResources.filter((r) => r.id !== id) }))
            }
            onPublishQuickNotice={handlePublishNotice}
          />
        );
      case 'adm_attendance':
        return (
          <AttendanceTrackerView
            events={state.events}
            registrations={state.registrations}
            onToggleCheckIn={(id) => {
              setState((prev) => ({
                ...prev,
                registrations: prev.registrations.map((r) =>
                  r.id === id ? { ...r, checked_in: !r.checked_in, checked_in_at: !r.checked_in ? new Date().toISOString() : null } : r
                ),
              }));
            }}
            onScanTicketCode={(code) => {
              const hit = state.registrations.find((r) => r.ticket_qr_code.toLowerCase() === code.trim().toLowerCase());
              if (!hit) return { ok: false, message: 'Ticket code not found in sandbox.' };
              return { ok: true, message: `Verified ${hit.student_name} (${hit.enrollment_no}) in sandbox.` };
            }}
          />
        );
      case 'adm_student_editor':
        return (
          <StudentPageEditorView
            config={state.studentPageConfig}
            isAdmin
            editorName="Dr. Kavita Sharma (Sandbox)"
            editorRole="admin"
            facultyMembers={state.facultyMembers}
            onSaveConfig={(next: StudentPageConfig) => {
              setState((prev) => ({ ...prev, studentPageConfig: next }));
              notify('Student page configuration updated in sandbox.');
            }}
            onUpdateFacultyPermission={(facId, allowed) =>
              handleUpdatePermissions(facId, { canEditStudentPage: allowed })
            }
          />
        );
      case 'adm_settings':
        return (
          <AdminSettingsView
            adminAccount={state.adminAccount!}
            onResetAppSetup={resetSandbox}
          />
        );
      case 'tool_studio':
        return (
          <PosterStudio
            events={state.events}
            onAttachPosterToEvent={(eventId, svg) => {
              setState((prev) => ({
                ...prev,
                events: prev.events.map((e) => (e.id === eventId ? { ...e, poster_svg: svg } : e)),
              }));
              notify('Poster attached in sandbox.');
            }}
          />
        );
      case 'tool_platform':
        return <PlatformHubView />;
      case 'tool_download_modal':
        return (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              In-Website Download &amp; Stay Modal Preview
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              The modal renders centered over the full viewport via portal. Click Stay &amp; Run in Website to dismiss it.
            </p>
            <DownloadCenterModal
              open
              onClose={() => setActiveView('adm_dashboard')}
              onDownloadSnapshot={handleSandboxDownloadBackup}
              onStayInWeb={() => notify('Staying inside website (sandbox preview).')}
            />
          </div>
        );
    }
  };

  const isFullPageView =
    activeView === 'stage1_admin' ||
    activeView === 'stage2_faculty' ||
    activeView === 'public_home' ||
    activeView === 'public_login' ||
    activeView === 'private_admin_login';

  return (
    <div
      data-dev-theme={devTheme === 'original' ? undefined : devTheme}
      className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
    >
      {/* Desktop Component Directory Sidebar */}
      <aside className="hidden md:flex flex-col sticky top-0 h-screen w-[264px] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-sm">
          <div className="w-[272px] max-w-[85vw] h-full bg-white dark:bg-slate-900 shadow-xl">
            {renderSidebarContent()}
          </div>
          <button
            type="button"
            className="flex-1"
            aria-label="Dismiss sidebar"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-50 h-14 px-4 md:px-6 border-b border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open component list"
              className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-700 text-white text-[10px] font-semibold uppercase tracking-wide shrink-0">
                  Dev Sandbox
                </span>
                <h1 className="font-display text-sm md:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {activeItem.label}
                </h1>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {activeItem.group} · {activeItem.note} · Changes stay isolated in memory
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeMenuOpen((o) => !o)}
                className="h-9 px-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                aria-expanded={themeMenuOpen}
                aria-label="Preview theme suggestions (copy only)"
              >
                <Palette className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Theme: {activeDevTheme.name.split(' (')[0]}</span>
                <span className="inline-flex items-center gap-0.5 shrink-0">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeDevTheme.primary }} />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeDevTheme.accent }} />
                </span>
              </button>

              {themeMenuOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-default"
                    aria-label="Close theme menu"
                    onClick={() => setThemeMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 z-50 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-2 space-y-1">
                    <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Preview Themes (Copy Only)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Only changes this explorer. Real app stays original.
                      </p>
                    </div>
                    {DEV_THEMES.map((t) => {
                      const selected = devTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setDevTheme(t.id);
                            setThemeMenuOpen(false);
                            notify(`Previewing "${t.name}" in copy only — real app unchanged.`);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                            selected
                              ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="inline-flex items-center gap-0.5 shrink-0">
                              <span className="h-4 w-4 rounded-l-md" style={{ backgroundColor: t.primary }} />
                              <span className="h-4 w-4 rounded-r-md" style={{ backgroundColor: t.accent }} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{t.name}</p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{t.desc}</p>
                            </div>
                          </div>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark mode"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onExitDevMode}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live App</span>
            </button>
          </div>
        </header>

        <main
          key={activeView}
          className={
            isFullPageView
              ? 'flex-1 w-full overflow-x-hidden'
              : 'flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-8 py-6 pb-16'
          }
        >
          {renderActiveComponent()}
        </main>
      </div>

      {registeringEvent && (
        <EventRegistrationModal
          event={registeringEvent}
          student={state.activeStudent}
          currentCount={state.registrations.filter((r) => r.event_id === registeringEvent.id).length}
          alreadyRegistered={state.registrations.some(
            (r) => r.event_id === registeringEvent.id && r.enrollment_no === state.activeStudent.enrollment_no
          )}
          onClose={() => setRegisteringEvent(null)}
          onConfirm={handleConfirmRegistration}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-4 z-[110] rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 text-xs font-medium shadow-lg max-w-sm animate-toast-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
