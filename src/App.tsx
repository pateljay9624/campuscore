/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Layers, LogOut, Menu, Moon, Sun, Terminal, X } from 'lucide-react';
import {
  createInitialSeedState,
  DEFAULT_PRELOADED_FACULTY,
  DEFAULT_SHARED_RESOURCES,
  DEFAULT_STUDENT_LOGIN_EVENTS,
  DEFAULT_STUDENT_PAGE_CONFIG,
  EVENT_IMAGES,
  SEEDED_STUDENT_AUTH,
} from './data/seedData';
import type {
  ActiveSection,
  AdminAccount,
  AuthSession,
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
  StudentLoginEvent,
  StudentPageConfig,
  UserRole,
} from './types/campus';
import {
  canChangeFacultyPassword,
  canChangeStudentPassword,
  canManageStudentRoster,
  canModifyStudentPage,
  canSubmitCollegeInfo,
  canViewCollegeInfoDirectory,
  formatDateTimeDMY,
  generateTicketCode,
} from './utils/campusLogic';
import {
  DesktopSidebar,
  MobileBottomNav,
  ROLE_LABELS,
  SECTION_TITLES,
} from './components/NavigationShell';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { EventDiscoveryView, NoticeBoardView } from './components/StudentViews';
import { EventRegistrationModal } from './components/EventRegistrationModal';
import {
  DigitalIdCardView,
  MyTicketsView,
  StudentLookupModal,
} from './components/TicketAndIdViews';
import { UtilitiesView } from './components/UtilitiesView';
import {
  AdminDashboardView,
  AttendanceTrackerView,
  EventBuilderView,
  NoticePublisherView,
  StudentOnboardingView,
} from './components/CollegeAdminViews';
import { AffiliatedCollegesView } from './components/UniversityAdminViews';
import {
  FacultyCollegeInfoSubmitView,
  FacultyOverviewView,
  FacultyStudentRosterAndLoginsView,
  ShareInfoHubView,
} from './components/FacultyViews';
import {
  AdminSettingsView,
  FacultyManagementView,
  StudentPageEditorView,
} from './components/AdminManagementViews';
import { PosterStudio } from './components/PosterStudio';
import { PlatformHubView } from './components/PlatformHub';
import { LandingAndAuth, type EntryMode } from './components/LandingAndAuth';
import { DevComponentExplorer } from './components/DevComponentExplorer';

const STORAGE_KEY = 'campus_connect_pro_state_v1';
const SESSION_KEY = 'campus_connect_pro_session_v1';
const THEME_KEY = 'campus_connect_theme';
const SEEDED_WITH_AUTH = new Set(['stu-1', 'stu-2', 'stu-3', 'stu-4', 'stu-6']);

function isPrivateAdminRouteRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash.toLowerCase() === '#admin' ||
    new URLSearchParams(window.location.search).get('portal') === 'admin'
  );
}

function isDevExplorerRouteRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash.toLowerCase() === '#dev' ||
    new URLSearchParams(window.location.search).get('mode') === 'dev'
  );
}

function loadInitialState(): CampusState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CampusState>;
      if (parsed && Array.isArray(parsed.events) && Array.isArray(parsed.notices) && parsed.activeStudent) {
        const seed = createInitialSeedState();
        const upgradedStudents = (parsed.preloadedStudents ?? seed.preloadedStudents).map((s) =>
          !s.password_hash && SEEDED_WITH_AUTH.has(s.id)
            ? {
                ...s,
                password_salt: SEEDED_STUDENT_AUTH.salt,
                password_hash: SEEDED_STUDENT_AUTH.hash,
              }
            : s
        );
        return {
          ...seed,
          ...parsed,
          adminAccount: parsed.adminAccount ?? null,
          facultyMembers: Array.isArray(parsed.facultyMembers) ? parsed.facultyMembers : [],
          preloadedFaculty: Array.isArray(parsed.preloadedFaculty)
            ? parsed.preloadedFaculty
            : DEFAULT_PRELOADED_FACULTY,
          collegeInfoEntries: Array.isArray(parsed.collegeInfoEntries) ? parsed.collegeInfoEntries : [],
          studentLoginEvents: Array.isArray(parsed.studentLoginEvents)
            ? parsed.studentLoginEvents
            : DEFAULT_STUDENT_LOGIN_EVENTS,
          sharedResources: Array.isArray(parsed.sharedResources)
            ? parsed.sharedResources
            : DEFAULT_SHARED_RESOURCES,
          studentPageConfig: parsed.studentPageConfig
            ? { ...DEFAULT_STUDENT_PAGE_CONFIG, ...parsed.studentPageConfig }
            : DEFAULT_STUDENT_PAGE_CONFIG,
          preloadedStudents: upgradedStudents,
        };
      }
    }
  } catch {
    // Fallback to deterministic seed
  }
  return createInitialSeedState();
}

function loadInitialSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AuthSession> & { role?: string };
      if (!parsed?.role) return null;
      if (parsed.role === 'student' || parsed.role === 'faculty' || parsed.role === 'admin') {
        return {
          role: parsed.role,
          student_id: parsed.student_id ?? null,
          faculty_id: parsed.faculty_id ?? null,
          email: parsed.email ?? '',
          display_name: parsed.display_name ?? 'User',
          logged_in_at: parsed.logged_in_at ?? new Date().toISOString(),
        };
      }
      // Migrate legacy role sessions to unified full-access Admin
      if (parsed.role === 'college_admin' || parsed.role === 'university_admin') {
        return {
          role: 'admin',
          student_id: null,
          faculty_id: null,
          email: parsed.email ?? '',
          display_name: parsed.display_name ?? 'Admin',
          logged_in_at: parsed.logged_in_at ?? new Date().toISOString(),
        };
      }
    }
  } catch {
    // Start at public Home Page
  }
  return null;
}

function getDefaultSection(role: UserRole): ActiveSection {
  if (role === 'admin') return 'dashboard';
  if (role === 'faculty') return 'faculty_home';
  return 'home';
}

export default function App() {
  const [state, setState] = useState<CampusState>(loadInitialState);
  const [session, setSession] = useState<AuthSession | null>(loadInitialSession);
  const [devMode, setDevMode] = useState<boolean>(isDevExplorerRouteRequested);
  const [entryMode, setEntryMode] = useState<EntryMode>(() =>
    isPrivateAdminRouteRequested() ? 'admin_private' : 'landing'
  );
  const [role, setRole] = useState<UserRole>(() => loadInitialSession()?.role ?? 'student');
  const [section, setSection] = useState<ActiveSection>(() =>
    getDefaultSection(loadInitialSession()?.role ?? 'student')
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [registeringEvent, setRegisteringEvent] = useState<CampusEvent | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Persist app state locally for offline resilience
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Persist active login session so reloads stay signed in until Log Out
  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  // React to /#admin and /#dev hash navigation
  useEffect(() => {
    const onHashChange = () => {
      if (isDevExplorerRouteRequested()) {
        setDevMode(true);
        return;
      }
      setDevMode(false);
      if (!session && isPrivateAdminRouteRequested()) {
        setEntryMode(state.adminAccount ? 'admin_private' : 'landing');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [session, state.adminAccount]);

  // Listen for OS theme changes when no manual override exists
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => {
      const saved = localStorage.getItem(THEME_KEY);
      if (!saved) {
        document.documentElement.classList.toggle('dark', e.matches);
        setIsDark(e.matches);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Close open overlays on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRegisteringEvent(null);
        setLookupOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  };

  const activeFaculty = useMemo(
    () =>
      session?.role === 'faculty'
        ? state.facultyMembers.find((f) => f.id === session.faculty_id) ?? null
        : null,
    [session, state.facultyMembers]
  );

  const activeCollege = useMemo(() => {
    if (role === 'faculty' && activeFaculty) {
      return state.colleges.find((c) => c.id === activeFaculty.college_id) ?? state.colleges[0];
    }
    return state.colleges.find((c) => c.id === state.activeStudent.college_id) ?? state.colleges[0];
  }, [role, activeFaculty, state.colleges, state.activeStudent.college_id]);

  const activeUniversity = state.universities[0];

  const canFacultyEditStudentPage = useMemo(
    () => canModifyStudentPage('faculty', activeFaculty, state.studentPageConfig),
    [activeFaculty, state.studentPageConfig]
  );

  const handleCompleteAdminSetup = (admin: AdminAccount) => {
    setState((prev) => {
      const uniCode = (admin.university_code ?? prev.universities[0]?.university_code ?? 'PSU-CA-01').trim().toUpperCase();
      const uniName = (admin.university_name ?? prev.universities[0]?.name ?? 'Pacific State University').trim();
      const uniState = (admin.university_state ?? prev.universities[0]?.state ?? 'California').trim();
      const nextUniversities = prev.universities.length > 0
        ? [
            { ...prev.universities[0], name: uniName, university_code: uniCode, state: uniState },
            ...prev.universities.slice(1),
          ]
        : [
            {
              id: 'uni-1',
              name: uniName,
              state: uniState,
              university_code: uniCode,
              created_at: new Date().toISOString(),
            },
          ];

      const codeUpper = admin.college_code.trim().toUpperCase();
      const exists = prev.colleges.some(
        (c) => c.college_code.toUpperCase() === codeUpper || c.name.toLowerCase() === admin.college_name.toLowerCase()
      );
      const nextColleges = exists
        ? prev.colleges
        : [
            {
              id: `col-${Date.now()}`,
              name: admin.college_name,
              college_code: codeUpper,
              university_id: nextUniversities[0].id,
              address: 'Primary Admin Campus',
              admin_email: admin.email,
              is_approved: true,
              created_at: new Date().toISOString(),
            },
            ...prev.colleges,
          ];
      return { ...prev, adminAccount: admin, universities: nextUniversities, colleges: nextColleges };
    });
    const adminSession: AuthSession = {
      role: 'admin',
      student_id: null,
      faculty_id: null,
      email: admin.email,
      display_name: admin.full_name,
      logged_in_at: new Date().toISOString(),
    };
    setSession(adminSession);
    setRole('admin');
    setSection('dashboard');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    showToast('Step 1 complete! Public Admin Portal is now hidden. Register Faculty next (Step 2) to unlock Students.');
  };

  const handleLoginSuccess = (
    newSession: AuthSession,
    student?: PreloadedStudent
  ) => {
    if (student) {
      handleVerifyStudent(student, true);
    }
    setSession(newSession);
    setRole(newSession.role);
    setSection(getDefaultSection(newSession.role));
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    showToast(`Welcome, ${newSession.display_name}.`);
  };

  const handleLogout = () => {
    setSession(null);
    setMobileMenuOpen(false);
    setEntryMode('landing');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    showToast('Signed out. Back on Home Page.');
  };

  const handleResetAppSetup = () => {
    setState((prev) => ({ ...prev, adminAccount: null, facultyMembers: [] }));
    setSession(null);
    setEntryMode('landing');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    showToast('3-step setup reset. Starting at Step 1: University Admin Registration.');
  };

  const handleUpdateStudentPassword = (studentId: string, salt: string, hash: string) => {
    const actorFaculty =
      session?.role === 'faculty' && session.faculty_id
        ? state.facultyMembers.find((f) => f.id === session.faculty_id) ?? null
        : null;
    if (!canChangeStudentPassword(role, actorFaculty)) {
      showToast('Only Faculty Coordinators and Admin can change student passwords.');
      return;
    }
    setState((prev) => ({
      ...prev,
      preloadedStudents: prev.preloadedStudents.map((s) =>
        s.id === studentId
          ? { ...s, is_registered: true, password_salt: salt, password_hash: hash }
          : s
      ),
    }));
    showToast('Student password updated.');
  };

  /* Faculty & Coordinator Handlers */
  const handleAddPreloadedFaculty = (entry: PreloadedFaculty) => {
    setState((prev) => ({
      ...prev,
      preloadedFaculty: [entry, ...prev.preloadedFaculty],
    }));
    showToast(`Pre-loaded ${entry.full_name} (${entry.faculty_code}) for registration auto-fill.`);
  };

  const handleDeletePreloadedFaculty = (id: string) => {
    setState((prev) => ({
      ...prev,
      preloadedFaculty: prev.preloadedFaculty.filter((f) => f.id !== id),
    }));
    showToast('Pre-loaded faculty record removed.');
  };

  const handleRegisterFaculty = (faculty: FacultyMember, matchedPreloadedId?: string) => {
    setState((prev) => ({
      ...prev,
      facultyMembers: [faculty, ...prev.facultyMembers],
      preloadedFaculty: prev.preloadedFaculty.map((pf) =>
        pf.id === matchedPreloadedId ||
        pf.faculty_code.toUpperCase() === faculty.faculty_code.toUpperCase() ||
        pf.email.toLowerCase() === faculty.email.toLowerCase()
          ? { ...pf, is_registered: true }
          : pf
      ),
    }));
    showToast(`Faculty Coordinator ${faculty.full_name} registered.`);
  };

  const handleToggleApproveFaculty = (facultyId: string) => {
    setState((prev) => ({
      ...prev,
      facultyMembers: prev.facultyMembers.map((f) =>
        f.id === facultyId ? { ...f, is_approved: !f.is_approved } : f
      ),
    }));
  };

  const handleUpdateFacultyPermissions = (facultyId: string, patch: Partial<FacultyPermissions>) => {
    setState((prev) => ({
      ...prev,
      facultyMembers: prev.facultyMembers.map((f) =>
        f.id === facultyId ? { ...f, permissions: { ...f.permissions, ...patch } } : f
      ),
    }));
    showToast('Faculty permissions updated.');
  };

  const handleDeleteFaculty = (facultyId: string) => {
    setState((prev) => ({
      ...prev,
      facultyMembers: prev.facultyMembers.filter((f) => f.id !== facultyId),
    }));
    showToast('Faculty account removed.');
  };

  const handleResetFacultyPassword = (facultyId: string, salt: string, hash: string) => {
    const actorFaculty =
      session?.role === 'faculty' && session.faculty_id
        ? state.facultyMembers.find((f) => f.id === session.faculty_id) ?? null
        : null;
    if (!canChangeFacultyPassword(role, actorFaculty, facultyId)) {
      showToast('Only Admin or authorized Faculty can change this faculty password.');
      return;
    }
    setState((prev) => ({
      ...prev,
      facultyMembers: prev.facultyMembers.map((f) =>
        f.id === facultyId ? { ...f, password_salt: salt, password_hash: hash } : f
      ),
    }));
    showToast('Faculty password updated.');
  };

  /* Shared Resources Handlers */
  const handleShareResource = (resource: SharedResource) => {
    setState((prev) => ({
      ...prev,
      sharedResources: [resource, ...prev.sharedResources],
    }));
    showToast(`Shared "${resource.title}" with students.`);
  };

  const handleDeleteResource = (resourceId: string) => {
    setState((prev) => ({
      ...prev,
      sharedResources: prev.sharedResources.filter((r) => r.id !== resourceId),
    }));
    showToast('Shared item removed.');
  };

  /* Student Page Config Handler */
  const handleSaveStudentPageConfig = (next: StudentPageConfig) => {
    setState((prev) => ({
      ...prev,
      studentPageConfig: next,
    }));
    showToast('Student Page updated for all students.');
  };

  /* Existing Student / Event / Notice / College Handlers */
  const handleMarkNoticeRead = (noticeId: string) => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) =>
        n.id === noticeId && !n.read_by.includes(prev.activeStudent.id)
          ? { ...n, read_by: [...n.read_by, prev.activeStudent.id] }
          : n
      ),
    }));
  };

  const handleMarkAllNoticesRead = () => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) =>
        n.read_by.includes(prev.activeStudent.id)
          ? n
          : { ...n, read_by: [...n.read_by, prev.activeStudent.id] }
      ),
    }));
    showToast('All notices marked as read.');
  };

  const handleConfirmRegistration = (payload: {
    eventId: string;
    teamName?: string;
    teamSize: number;
    responses: Record<string, string | boolean>;
  }) => {
    const code = generateTicketCode(payload.eventId, state.activeStudent.enrollment_no);
    const newReg: EventRegistration = {
      id: `reg-${Date.now()}`,
      event_id: payload.eventId,
      student_id: state.activeStudent.id,
      enrollment_no: state.activeStudent.enrollment_no,
      student_name: state.activeStudent.full_name,
      department: state.activeStudent.department,
      registration_date: new Date().toISOString(),
      team_name: payload.teamName,
      team_size: payload.teamSize,
      custom_responses: payload.responses,
      ticket_qr_code: code,
      checked_in: false,
      checked_in_at: null,
      certificate_issued: false,
    };

    setState((prev) => ({
      ...prev,
      registrations: [newReg, ...prev.registrations],
    }));
    setRegisteringEvent(null);
    setSection('tickets');
    showToast(`Ticket ${code} generated and saved offline.`);
  };

  const handleVerifyStudent = (student: PreloadedStudent, recordLogin = false) => {
    const college = state.colleges.find((c) => c.id === student.college_id) ?? state.colleges[0];
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextLoginEvents: StudentLoginEvent[] = recordLogin
        ? [
            {
              id: `slogin-${Date.now()}`,
              student_id: student.id,
              college_id: student.college_id,
              enrollment_no: student.enrollment_no,
              student_name: student.full_name,
              department: student.department,
              semester: student.current_semester,
              section: student.section,
              login_at: nowIso,
            },
            ...prev.studentLoginEvents,
          ]
        : prev.studentLoginEvents;

      return {
        ...prev,
        preloadedStudents: prev.preloadedStudents.map((s) =>
          s.id === student.id
            ? {
                ...s,
                is_registered: true,
                ...(recordLogin
                  ? {
                      login_count: (s.login_count ?? 0) + 1,
                      last_login_at: nowIso,
                    }
                  : {}),
              }
            : s
        ),
        studentLoginEvents: nextLoginEvents,
        activeStudent: {
          id: student.id,
          enrollment_no: student.enrollment_no,
          college_id: student.college_id,
          full_name: student.full_name,
          email: student.email,
          phone: student.phone,
          department: student.department,
          semester: student.current_semester,
          batch_year: student.batch_year,
          section: student.section,
          roll_number: student.roll_number,
          guardian_phone: student.guardian_phone,
          blood_group: student.blood_group,
          address: student.address,
          avatar_url: student.enrollment_no === 'EN2026CS042' ? EVENT_IMAGES.avatar : '',
          qr_code_value: `CCP-ID:${college.college_code}:${student.enrollment_no}:VERIFIED`,
          verified_at: nowIso,
        },
      };
    });
    setLookupOpen(false);
  };

  const handleVotePoll = (pollId: string, option: string) => {
    setState((prev) => {
      const filtered = prev.pollVotes.filter(
        (v) => !(v.poll_id === pollId && v.student_id === prev.activeStudent.id)
      );
      return {
        ...prev,
        pollVotes: [
          ...filtered,
          {
            id: `vote-${Date.now()}`,
            poll_id: pollId,
            student_id: prev.activeStudent.id,
            selected_option: option,
            created_at: new Date().toISOString(),
          },
        ],
      };
    });
    showToast('Your vote has been recorded.');
  };

  const handleSubmitGrievance = (
    category: Grievance['category'],
    message: string,
    isAnonymous: boolean
  ) => {
    const entry: Grievance = {
      id: `grv-${Date.now()}`,
      student_id: isAnonymous ? null : state.activeStudent.id,
      student_label: isAnonymous
        ? 'Anonymous'
        : `${state.activeStudent.full_name} (${state.activeStudent.enrollment_no})`,
      college_id: activeCollege.id,
      category,
      message,
      status: 'Submitted',
      is_anonymous: isAnonymous,
      created_at: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, grievances: [entry, ...prev.grievances] }));
  };

  const handleToggleClub = (clubId: string) => {
    setState((prev) => ({
      ...prev,
      clubs: prev.clubs.map((c) =>
        c.id === clubId
          ? {
              ...c,
              joined: !c.joined,
              member_count: c.joined ? c.member_count - 1 : c.member_count + 1,
            }
          : c
      ),
    }));
  };

  const handleImportStudents = (incoming: PreloadedStudent[]) => {
    setState((prev) => ({
      ...prev,
      preloadedStudents: [...incoming, ...prev.preloadedStudents],
    }));
    showToast(`Imported ${incoming.length} student records.`);
  };

  const handleCreateEvent = (event: CampusEvent) => {
    setState((prev) => ({
      ...prev,
      events: [event, ...prev.events],
    }));
    showToast(`Event "${event.title}" published.`);
  };

  const handlePublishNotice = (notice: Notice) => {
    setState((prev) => ({
      ...prev,
      notices: [notice, ...prev.notices],
    }));
    showToast(`Notice "${notice.title}" sent.`);
  };

  const handleToggleCheckIn = (regId: string) => {
    setState((prev) => ({
      ...prev,
      registrations: prev.registrations.map((r) =>
        r.id === regId
          ? {
              ...r,
              checked_in: !r.checked_in,
              checked_in_at: !r.checked_in ? new Date().toISOString() : null,
              certificate_issued: !r.checked_in ? true : r.certificate_issued,
            }
          : r
      ),
    }));
  };

  const handleScanTicketCode = (code: string) => {
    const normalized = code.toUpperCase();
    const target = state.registrations.find((r) => r.ticket_qr_code.toUpperCase() === normalized);
    if (!target) {
      return { ok: false, message: `No registration matched ticket code "${code}".` };
    }
    if (target.checked_in) {
      return { ok: true, message: `${target.student_name} (${target.enrollment_no}) is already checked in.` };
    }
    handleToggleCheckIn(target.id);
    return { ok: true, message: `Checked in ${target.student_name} (${target.enrollment_no}) and issued certificate.` };
  };

  const handleToggleApproveCollege = (collegeId: string) => {
    setState((prev) => ({
      ...prev,
      colleges: prev.colleges.map((c) =>
        c.id === collegeId ? { ...c, is_approved: !c.is_approved } : c
      ),
    }));
  };

  const handleRegisterCollege = (college: College) => {
    setState((prev) => ({
      ...prev,
      colleges: [...prev.colleges, college],
    }));
    showToast(`Registered ${college.name}.`);
  };

  /* Private College Information Handlers (Only Admin can view full directory) */
  const handleAddCollegeInfo = (entry: CollegeInfoEntry) => {
    setState((prev) => ({
      ...prev,
      collegeInfoEntries: [entry, ...prev.collegeInfoEntries],
    }));
    showToast(
      entry.added_by_role === 'faculty'
        ? `Submitted privately to Admin on ${formatDateTimeDMY(entry.created_at)}.`
        : `College info saved on ${formatDateTimeDMY(entry.created_at)}.`
    );
  };

  const handleDeleteCollegeInfo = (entryId: string) => {
    if (!canViewCollegeInfoDirectory(role)) return;
    setState((prev) => ({
      ...prev,
      collegeInfoEntries: prev.collegeInfoEntries.filter((e) => e.id !== entryId),
    }));
    showToast('College information record deleted.');
  };

  const handleAttachPoster = (eventId: string, svg: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? { ...e, poster_svg: svg } : e)),
    }));
    showToast('Layered poster attached to event.');
  };

  /* Safe in-website offline backup download (respects RBAC; never includes password hashes/salts) */
  const handleDownloadCampusBackup = () => {
    const base = {
      app: 'CampusCore',
      exported_at: new Date().toISOString(),
      exported_role: role,
      university: state.universities,
      colleges: state.colleges.map(({ id, name, college_code, address, is_approved, created_at }) => ({
        id,
        name,
        college_code,
        address,
        is_approved,
        created_at,
      })),
      events: state.events.map(({ poster_svg: _omitSvg, ...ev }) => ev),
      notices: state.notices,
      sharedResources: state.sharedResources,
    };

    const payload =
      role === 'admin'
        ? {
            ...base,
            collegeInfoEntries: state.collegeInfoEntries,
            preloadedFaculty: state.preloadedFaculty.map(
              ({ id, college_id, faculty_code, full_name, email, phone, department, designation, coordinator_role, is_registered, created_at }) => ({
                id,
                college_id,
                faculty_code,
                full_name,
                email,
                phone,
                department,
                designation,
                coordinator_role,
                is_registered,
                created_at,
              })
            ),
            facultyMembers: state.facultyMembers.map(
              ({ password_hash: _h, password_salt: _s, ...fac }) => fac
            ),
            students: state.preloadedStudents.map(
              ({ password_hash: _h, password_salt: _s, ...stu }) => stu
            ),
            studentLoginEvents: state.studentLoginEvents,
            registrations: state.registrations,
          }
        : role === 'faculty'
        ? {
            ...base,
            students: state.preloadedStudents.map(
              ({ password_hash: _h, password_salt: _s, ...stu }) => stu
            ),
            studentLoginEvents: state.studentLoginEvents,
            registrations: state.registrations,
          }
        : {
            ...base,
            studentProfile: {
              full_name: state.activeStudent.full_name,
              enrollment_no: state.activeStudent.enrollment_no,
              department: state.activeStudent.department,
              semester: state.activeStudent.semester,
              batch_year: state.activeStudent.batch_year,
              college_id: state.activeStudent.college_id,
            },
            myTickets: state.registrations.filter(
              (r) => r.enrollment_no === state.activeStudent.enrollment_no
            ),
          };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `CampusCore_${role}_backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Offline backup downloaded (.json). Staying in website.');
  };

  if (devMode) {
    return (
      <>
        <DevComponentExplorer
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onExitDevMode={() => {
            if (window.location.search.includes('mode=dev')) {
              const url = new URL(window.location.href);
              url.searchParams.delete('mode');
              window.history.replaceState({}, '', url.pathname + url.search);
            } else {
              window.location.hash = '';
            }
            setDevMode(false);
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!session) {
    return (
      <>
        <LandingAndAuth
          mode={entryMode}
          onModeChange={setEntryMode}
          adminAccount={state.adminAccount}
          students={state.preloadedStudents}
          preloadedFaculty={state.preloadedFaculty}
          facultyMembers={state.facultyMembers}
          events={state.events}
          notices={state.notices}
          colleges={state.colleges}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onCompleteAdminSetup={handleCompleteAdminSetup}
          onLoginSuccess={handleLoginSuccess}
          onActivateStudentPassword={handleUpdateStudentPassword}
          onRegisterFaculty={handleRegisterFaculty}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-6 right-4 z-50 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 text-xs font-medium shadow-lg max-w-sm animate-toast-in"
          >
            {toast}
          </div>
        )}
        <OfflineIndicator />
      </>
    );
  }

  const displayName =
    role === 'student'
      ? `${state.activeStudent.full_name} (${state.activeStudent.enrollment_no})`
      : role === 'faculty' && activeFaculty
      ? `${activeFaculty.full_name} (${activeFaculty.faculty_code})`
      : `${state.adminAccount?.full_name ?? 'Admin'} · Full Access`;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <DesktopSidebar
        role={role}
        section={section}
        collapsed={sidebarCollapsed}
        isDark={isDark}
        studentPageConfig={state.studentPageConfig}
        canFacultyEditStudentPage={canFacultyEditStudentPage}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSectionChange={(s) => setSection(s)}
        onToggleTheme={toggleTheme}
        onOpenStudentLookup={() => setLookupOpen(true)}
        onLogout={handleLogout}
        activeStudentName={state.activeStudent.full_name}
        onDownloadSnapshot={handleDownloadCampusBackup}
        onStayInWeb={() => showToast('Continuing in website — offline cache is active.')}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 md:h-16 px-4 md:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-base md:text-lg font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
              {SECTION_TITLES[section]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {displayName}
            </span>
            <PWAInstallButton
              compact
              onDownloadSnapshot={handleDownloadCampusBackup}
              onStayInWeb={() => showToast('Continuing in website — offline cache is active.')}
            />
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </header>

        <main
          key={`${role}-${section}`}
          className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-8 py-6 pb-24 md:pb-12 animate-fade-up"
        >
          {/* STUDENT SECTIONS */}
          {section === 'home' && (
            <NoticeBoardView
              notices={state.notices}
              student={state.activeStudent}
              collegeName={activeCollege.name}
              events={state.events}
              registrations={state.registrations}
              sharedResources={state.sharedResources}
              studentPageConfig={state.studentPageConfig}
              onMarkRead={handleMarkNoticeRead}
              onMarkAllRead={handleMarkAllNoticesRead}
              onJumpToEvents={() => setSection('events')}
              onJumpToId={() => setSection('id_card')}
              onJumpToTickets={() => setSection('tickets')}
              onJumpToUtilities={() => setSection('utilities')}
            />
          )}

          {section === 'events' && (
            <EventDiscoveryView
              events={state.events}
              registrations={state.registrations}
              student={state.activeStudent}
              onSelectRegister={(ev) => setRegisteringEvent(ev)}
            />
          )}

          {section === 'tickets' && (
            <MyTicketsView
              student={state.activeStudent}
              events={state.events}
              registrations={state.registrations}
              onBrowseEvents={() => setSection('events')}
            />
          )}

          {section === 'id_card' && (
            <DigitalIdCardView
              student={state.activeStudent}
              college={activeCollege}
              onOpenLookup={() => setLookupOpen(true)}
            />
          )}

          {section === 'utilities' && (
            <UtilitiesView
              student={state.activeStudent}
              notices={state.notices}
              events={state.events}
              polls={state.polls}
              pollVotes={state.pollVotes}
              grievances={state.grievances}
              clubs={state.clubs}
              onVotePoll={handleVotePoll}
              onSubmitGrievance={handleSubmitGrievance}
              onToggleClub={handleToggleClub}
            />
          )}

          {/* FACULTY COORDINATOR SECTIONS */}
          {section === 'faculty_home' && activeFaculty && (
            <FacultyOverviewView
              faculty={activeFaculty}
              college={activeCollege}
              events={state.events}
              notices={state.notices}
              sharedResources={state.sharedResources}
              students={state.preloadedStudents}
              studentPageConfig={state.studentPageConfig}
              facultyMembers={state.facultyMembers}
              onResetFacultyPassword={handleResetFacultyPassword}
              onNavigate={(target) => setSection(target)}
            />
          )}

          {section === 'faculty_students' && activeFaculty && (
            canManageStudentRoster('faculty', activeFaculty) ? (
              <FacultyStudentRosterAndLoginsView
                faculty={activeFaculty}
                colleges={state.colleges}
                students={state.preloadedStudents}
                loginEvents={state.studentLoginEvents}
                onAddStudent={(stu) => handleImportStudents([stu])}
                onResetStudentPassword={handleUpdateStudentPassword}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                Admin has restricted student roster and login tracker access for your account.
              </div>
            )
          )}

          {section === 'faculty_share' && activeFaculty && (
            activeFaculty.permissions.canShareInfo ? (
              <ShareInfoHubView
                resources={state.sharedResources}
                colleges={state.colleges}
                defaultCollegeId={activeFaculty.college_id}
                authorName={activeFaculty.full_name}
                authorRole="faculty"
                defaultDepartment={activeFaculty.department}
                onShareResource={handleShareResource}
                onDeleteResource={handleDeleteResource}
                onPublishQuickNotice={handlePublishNotice}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                Admin has restricted information-sharing permissions for your account.
              </div>
            )
          )}

          {section === 'faculty_college_info' && activeFaculty && (
            canSubmitCollegeInfo('faculty', activeFaculty) ? (
              <FacultyCollegeInfoSubmitView
                faculty={activeFaculty}
                colleges={state.colleges}
                onSubmitCollegeInfo={handleAddCollegeInfo}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                Admin has restricted college information submission for your account.
              </div>
            )
          )}

          {section === 'faculty_events' && activeFaculty && (
            activeFaculty.permissions.canCoordinateEvents ? (
              <EventBuilderView
                events={state.events}
                collegeId={activeFaculty.college_id}
                onCreateEvent={handleCreateEvent}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                Admin has restricted event coordination permissions for your account.
              </div>
            )
          )}

          {section === 'faculty_attendance' && activeFaculty && (
            activeFaculty.permissions.canCheckIn ? (
              <AttendanceTrackerView
                events={state.events}
                registrations={state.registrations}
                onToggleCheckIn={handleToggleCheckIn}
                onScanTicketCode={handleScanTicketCode}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                Admin has restricted QR attendance check-in permissions for your account.
              </div>
            )
          )}

          {/* UNIFIED FULL-ACCESS ADMIN SECTIONS */}
          {section === 'dashboard' && role === 'admin' && (
            <AdminDashboardView
              students={state.preloadedStudents}
              events={state.events}
              registrations={state.registrations}
              notices={state.notices}
              onQuickNavigate={(target) => setSection(target)}
            />
          )}

          {section === 'uni_colleges' && canViewCollegeInfoDirectory(role) && (
            <AffiliatedCollegesView
              colleges={state.colleges}
              universityId={activeUniversity.id}
              collegeInfoEntries={state.collegeInfoEntries}
              adminId={state.adminAccount?.id ?? 'admin-1'}
              adminName={state.adminAccount?.full_name ?? 'Admin'}
              onToggleApprove={handleToggleApproveCollege}
              onRegisterCollege={handleRegisterCollege}
              onAddCollegeInfo={handleAddCollegeInfo}
              onDeleteCollegeInfo={handleDeleteCollegeInfo}
            />
          )}

          {section === 'students' && role === 'admin' && (
            <StudentOnboardingView
              students={state.preloadedStudents}
              collegeId={activeCollege.id}
              colleges={state.colleges}
              onImportStudents={handleImportStudents}
              onResetStudentPassword={handleUpdateStudentPassword}
            />
          )}

          {section === 'faculty_admin' && role === 'admin' && (
            <FacultyManagementView
              facultyMembers={state.facultyMembers}
              preloadedFaculty={state.preloadedFaculty}
              colleges={state.colleges}
              adminName={state.adminAccount?.full_name ?? 'Admin'}
              onAddPreloadedFaculty={handleAddPreloadedFaculty}
              onDeletePreloadedFaculty={handleDeletePreloadedFaculty}
              onAddFaculty={handleRegisterFaculty}
              onToggleApprove={handleToggleApproveFaculty}
              onUpdatePermissions={handleUpdateFacultyPermissions}
              onDeleteFaculty={handleDeleteFaculty}
              onResetPassword={handleResetFacultyPassword}
            />
          )}

          {section === 'events_admin' && role === 'admin' && (
            <EventBuilderView
              events={state.events}
              collegeId={activeCollege.id}
              onCreateEvent={handleCreateEvent}
            />
          )}

          {section === 'notices_admin' && role === 'admin' && (
            <NoticePublisherView
              notices={state.notices}
              senderRole="college"
              collegeId={activeCollege.id}
              authorName={`${state.adminAccount?.full_name ?? 'Admin'} (Admin)`}
              onPublishNotice={handlePublishNotice}
            />
          )}

          {section === 'shared_info_admin' && role === 'admin' && (
            <ShareInfoHubView
              resources={state.sharedResources}
              colleges={state.colleges}
              defaultCollegeId={activeCollege.id}
              authorName={state.adminAccount?.full_name ?? 'Admin'}
              authorRole="admin"
              onShareResource={handleShareResource}
              onDeleteResource={handleDeleteResource}
              onPublishQuickNotice={handlePublishNotice}
            />
          )}

          {section === 'attendance' && role === 'admin' && (
            <AttendanceTrackerView
              events={state.events}
              registrations={state.registrations}
              onToggleCheckIn={handleToggleCheckIn}
              onScanTicketCode={handleScanTicketCode}
            />
          )}

          {/* STUDENT PAGE EDITOR — Enforced access control */}
          {section === 'student_page_editor' &&
            (canModifyStudentPage(role, activeFaculty, state.studentPageConfig) ? (
              <StudentPageEditorView
                config={state.studentPageConfig}
                isAdmin={role === 'admin'}
                editorName={
                  role === 'admin'
                    ? state.adminAccount?.full_name ?? 'Admin'
                    : activeFaculty?.full_name ?? 'Faculty'
                }
                editorRole={role === 'admin' ? 'admin' : 'faculty'}
                facultyMembers={state.facultyMembers}
                onSaveConfig={handleSaveStudentPageConfig}
                onUpdateFacultyPermission={(facId, allowed) =>
                  handleUpdateFacultyPermissions(facId, { canEditStudentPage: allowed })
                }
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                You do not have permission to modify the Student Page. Contact your Admin for edit access.
              </div>
            ))}

          {section === 'admin_settings' && role === 'admin' && state.adminAccount && (
            <AdminSettingsView
              adminAccount={state.adminAccount}
              onResetAppSetup={handleResetAppSetup}
            />
          )}

          {section === 'studio' && (role === 'admin' || role === 'faculty') && (
            <PosterStudio
              events={state.events}
              onAttachPosterToEvent={handleAttachPoster}
            />
          )}

          {section === 'platform' && (role === 'admin' || role === 'faculty') && (
            <PlatformHubView />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomNav
        role={role}
        section={section}
        studentPageConfig={state.studentPageConfig}
        canFacultyEditStudentPage={canFacultyEditStudentPage}
        onSectionChange={(s) => setSection(s)}
      />

      {/* Mobile Slide-Over Menu Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace menu"
        >
          <div className="w-[290px] max-w-[85vw] h-full bg-white dark:bg-slate-900 p-5 flex flex-col gap-5 overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-slate-900 dark:text-slate-100">CampusCore</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Signed in as
              </p>
              <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
                {ROLE_LABELS[role]}
              </p>
            </div>

            {(role === 'admin' || role === 'faculty') && (
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-400">Tools & Export</p>
                <button
                  type="button"
                  onClick={() => {
                    setSection('studio');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 h-11 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Layers className="h-4.5 w-4.5 text-teal-600" />
                  Poster Studio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSection('platform');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 h-11 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Terminal className="h-4.5 w-4.5 text-indigo-600" />
                  Schema & Builds
                </button>
              </div>
            )}

            <div className="mt-auto space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <PWAInstallButton
                onDownloadSnapshot={handleDownloadCampusBackup}
                onStayInWeb={() => {
                  setMobileMenuOpen(false);
                  showToast('Continuing in website — offline cache is active.');
                }}
              />
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-center gap-2 h-11 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 h-11 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-medium hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Dismiss menu backdrop"
            className="flex-1"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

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

      {lookupOpen && (
        <StudentLookupModal
          preloadedStudents={state.preloadedStudents}
          activeEnrollment={state.activeStudent.enrollment_no}
          onClose={() => setLookupOpen(false)}
          onVerifyStudent={handleVerifyStudent}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 text-xs font-medium shadow-lg max-w-sm animate-toast-in"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
