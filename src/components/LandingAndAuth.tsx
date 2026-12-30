import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Download,
  GraduationCap,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  MapPin,
  Moon,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminAccount,
  AuthSession,
  CampusEvent,
  College,
  FacultyCoordinatorRole,
  FacultyMember,
  Notice,
  PreloadedFaculty,
  PreloadedStudent,
} from '../types/campus';
import { EVENT_IMAGES } from '../data/seedData';
import {
  formatDateTimeDMY,
  generateSalt,
  getOnboardingStage,
  hashPassword,
  lookupPreloadedFaculty,
  lookupPreloadedStudent,
  validateAdminSetupInput,
  validateFacultyRegistrationInput,
  verifyAdminCredentials,
  verifyFacultyCredentials,
  verifyStudentCredentials,
} from '../utils/campusLogic';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { DownloadCenterModal } from './PWAInstallButton';
import { PasswordInput } from './PasswordInput';

export type EntryMode = 'landing' | 'login' | 'admin_private';
export type LoginTab = 'student' | 'faculty' | 'faculty_register';

const LOGIN_TAB_ORDER: readonly LoginTab[] = ['student', 'faculty', 'faculty_register'];

interface LandingAndAuthProps {
  mode: EntryMode;
  onModeChange: (mode: EntryMode) => void;
  adminAccount: AdminAccount | null;
  students: PreloadedStudent[];
  preloadedFaculty: PreloadedFaculty[];
  facultyMembers: FacultyMember[];
  events: CampusEvent[];
  notices: Notice[];
  colleges: College[];
  isDark: boolean;
  onToggleTheme: () => void;
  onCompleteAdminSetup: (admin: AdminAccount) => void;
  onLoginSuccess: (
    session: AuthSession,
    student?: PreloadedStudent,
    faculty?: FacultyMember
  ) => void;
  onActivateStudentPassword?: (studentId: string, salt: string, hash: string) => void;
  onRegisterFaculty: (faculty: FacultyMember, matchedPreloadedId?: string) => void;
}

const DEPARTMENTS = ['Computer Science', 'Electronics', 'Data Science', 'Mechanical', 'Civil', 'Design'];
const COORDINATOR_ROLES: FacultyCoordinatorRole[] = [
  'Event Coordinator',
  'Notice & Info Coordinator',
  'Department Coordinator',
  'General Faculty',
];

export const LandingAndAuth: React.FC<LandingAndAuthProps> = ({
  mode,
  onModeChange,
  adminAccount,
  students,
  preloadedFaculty,
  facultyMembers,
  events,
  notices,
  colleges,
  isDark,
  onToggleTheme,
  onCompleteAdminSetup,
  onLoginSuccess,
  onRegisterFaculty,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [loginTab, setLoginTab] = useState<LoginTab>('student');
  const [tabSlideClass, setTabSlideClass] = useState<'animate-slide-right' | 'animate-slide-left'>('animate-slide-right');
  const [errorTick, setErrorTick] = useState(0);
  const [logoTapCount, setLogoTapCount] = useState(0);

  const onboardingStage = getOnboardingStage(adminAccount, facultyMembers);

  // Step 1: First-time University Admin Registration form state
  const [setupName, setSetupName] = useState('');
  const [setupUniName, setSetupUniName] = useState('Pacific State University');
  const [setupUniCode, setSetupUniCode] = useState('PSU-CA-01');
  const [setupUniState, setSetupUniState] = useState('California');
  const [setupCollegeName, setSetupCollegeName] = useState('Westbridge Institute of Technology');
  const [setupCollegeCode, setSetupCollegeCode] = useState('WIT-104');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupBusy, setSetupBusy] = useState(false);

  // Private Admin Login form state (only reachable via /#admin or 5 logo taps)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);

  // Selected college shared by Student & Faculty forms
  const defaultCollegeId = useMemo(
    () => colleges.find((c) => c.is_approved)?.id ?? colleges[0]?.id ?? '',
    [colleges]
  );
  const [selectedCollegeId, setSelectedCollegeId] = useState(defaultCollegeId);
  const activeCollegeSelection = useMemo(
    () => (colleges.some((c) => c.id === selectedCollegeId) ? selectedCollegeId : defaultCollegeId),
    [colleges, selectedCollegeId, defaultCollegeId]
  );

  // Student Login form state
  const [enrollmentInput, setEnrollmentInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [studentError, setStudentError] = useState<string | null>(null);
  const [studentBusy, setStudentBusy] = useState(false);

  // Faculty Login form state
  const [facIdentifier, setFacIdentifier] = useState('');
  const [facPassword, setFacPassword] = useState('');
  const [facLoginError, setFacLoginError] = useState<string | null>(null);
  const [facLoginBusy, setFacLoginBusy] = useState(false);

  const switchLoginTab = (nextTab: LoginTab) => {
    const prevIdx = LOGIN_TAB_ORDER.indexOf(loginTab);
    const nextIdx = LOGIN_TAB_ORDER.indexOf(nextTab);
    if (nextIdx !== prevIdx) {
      setTabSlideClass(nextIdx > prevIdx ? 'animate-slide-right' : 'animate-slide-left');
    }
    setLoginTab(nextTab);
    setStudentError(null);
    setFacLoginError(null);
    setFacRegError(null);
  };

  // Faculty Registration form state
  const [facRegCode, setFacRegCode] = useState('');
  const [facRegName, setFacRegName] = useState('');
  const [facRegDept, setFacRegDept] = useState('Computer Science');
  const [facRegRole, setFacRegRole] = useState<FacultyCoordinatorRole>('Event Coordinator');
  const [facRegEmail, setFacRegEmail] = useState('');
  const [facRegPhone, setFacRegPhone] = useState('');
  const [facRegPassword, setFacRegPassword] = useState('');
  const [facRegError, setFacRegError] = useState<string | null>(null);
  const [facRegSuccess, setFacRegSuccess] = useState<string | null>(null);
  const [facRegBusy, setFacRegBusy] = useState(false);
  const [matchedPreloadedFaculty, setMatchedPreloadedFaculty] = useState<PreloadedFaculty | null>(null);

  // Auto-matched student essential records (live auto-fill on Enrollment ID input)
  const matchedLoginStudent = useMemo(
    () => lookupPreloadedStudent(students, enrollmentInput),
    [students, enrollmentInput]
  );

  const applyFacultyAutoFill = (record: PreloadedFaculty) => {
    setMatchedPreloadedFaculty(record);
    setSelectedCollegeId(record.college_id);
    setFacRegCode(record.faculty_code);
    setFacRegName(record.full_name);
    setFacRegDept(record.department);
    setFacRegRole(record.coordinator_role);
    setFacRegEmail(record.email);
    setFacRegPhone(record.phone === 'Not provided' ? '' : record.phone);
    setFacRegError(null);
  };

  const handleFacultyCodeChange = (val: string) => {
    setFacRegCode(val);
    const hit = lookupPreloadedFaculty(preloadedFaculty, val);
    if (hit) {
      applyFacultyAutoFill(hit);
    } else if (matchedPreloadedFaculty && matchedPreloadedFaculty.faculty_code.toLowerCase() !== val.trim().toLowerCase()) {
      setMatchedPreloadedFaculty(null);
    }
  };

  const handleFacultyEmailChange = (val: string) => {
    setFacRegEmail(val);
    const hit = lookupPreloadedFaculty(preloadedFaculty, val);
    if (hit) {
      applyFacultyAutoFill(hit);
    }
  };

  const handleStudentLoginIdChange = (val: string) => {
    setEnrollmentInput(val);
    const hit = lookupPreloadedStudent(students, val);
    if (hit) {
      setSelectedCollegeId(hit.college_id);
      setStudentError(null);
    }
  };

  const featuredEvents = useMemo(() => events.slice(0, 3), [events]);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setInstallGuideOpen(true);
    }
  };

  const openLoginWithTab = (tab: LoginTab) => {
    switchLoginTab(tab);
    setFacRegSuccess(null);
    onModeChange('login');
  };

  const handleSecretLogoTap = () => {
    if (!adminAccount) return;
    const next = logoTapCount + 1;
    if (next >= 5) {
      setLogoTapCount(0);
      window.location.hash = 'admin';
      onModeChange('admin_private');
    } else {
      setLogoTapCount(next);
    }
  };

  const handleFirstTimeAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    const check = validateAdminSetupInput({
      full_name: setupName,
      university_name: setupUniName,
      university_code: setupUniCode,
      college_name: setupCollegeName,
      college_code: setupCollegeCode,
      email: setupEmail,
      password: setupPassword,
      confirm_password: setupConfirmPassword,
    });
    if (!check.ok) {
      setSetupError(check.errors.join(' '));
      setErrorTick((t) => t + 1);
      return;
    }
    setSetupBusy(true);
    try {
      const salt = generateSalt();
      const hash = await hashPassword(setupPassword, salt);
      const admin: AdminAccount = {
        id: `adm-${Date.now()}`,
        full_name: setupName.trim(),
        email: setupEmail.trim().toLowerCase(),
        university_name: setupUniName.trim(),
        university_code: setupUniCode.trim().toUpperCase(),
        university_state: setupUniState.trim() || 'California',
        college_name: setupCollegeName.trim(),
        college_code: setupCollegeCode.trim().toUpperCase(),
        password_salt: salt,
        password_hash: hash,
        registered_at: new Date().toISOString(),
      };
      onCompleteAdminSetup(admin);
    } finally {
      setSetupBusy(false);
    }
  };

  const handlePrivateAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminBusy(true);
    try {
      const res = await verifyAdminCredentials(adminAccount, adminEmail, adminPassword);
      if (!res.ok) {
        if (res.reason === 'not_configured') {
          setAdminError('No Admin account is registered yet.');
        } else if (res.reason === 'empty_fields') {
          setAdminError('Please enter your Admin email and password.');
        } else {
          setAdminError('Incorrect Admin email or password.');
        }
        setErrorTick((t) => t + 1);
        return;
      }
      onLoginSuccess({
        role: 'admin',
        student_id: null,
        faculty_id: null,
        email: res.admin.email,
        display_name: res.admin.full_name,
        logged_in_at: new Date().toISOString(),
      });
    } finally {
      setAdminBusy(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError(null);
    if (!activeCollegeSelection) {
      setStudentError('Please select your college first.');
      setErrorTick((t) => t + 1);
      return;
    }
    setStudentBusy(true);
    try {
      const result = await verifyStudentCredentials(students, enrollmentInput, passwordInput);
      if (!result.ok) {
        if (result.reason === 'empty_fields') {
          setStudentError('Please enter both your Student ID and password.');
        } else if (result.reason === 'not_found') {
          setStudentError('Student ID not found. Check your Enrollment ID or contact your college admin.');
        } else if (result.reason === 'no_password') {
          setStudentError('No password set yet. Ask your Faculty Coordinator or College Admin to set your password.');
        } else {
          setStudentError('Incorrect password. Only your Faculty Coordinator or College Admin can reset student passwords.');
        }
        setErrorTick((t) => t + 1);
        return;
      }
      if (result.student.college_id !== activeCollegeSelection) {
        const actualCol = colleges.find((c) => c.id === result.student.college_id);
        setStudentError(
          `${result.student.enrollment_no} belongs to ${actualCol ? `${actualCol.name} (${actualCol.college_code})` : 'another college'}. Please select that college above.`
        );
        setErrorTick((t) => t + 1);
        return;
      }
      onLoginSuccess(
        {
          role: 'student',
          student_id: result.student.id,
          faculty_id: null,
          email: result.student.email,
          display_name: result.student.full_name,
          logged_in_at: new Date().toISOString(),
        },
        result.student
      );
    } finally {
      setStudentBusy(false);
    }
  };

  const handleFacultyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFacLoginError(null);
    setFacLoginBusy(true);
    try {
      const result = await verifyFacultyCredentials(
        facultyMembers,
        activeCollegeSelection,
        facIdentifier,
        facPassword
      );
      if (!result.ok) {
        if (result.reason === 'empty_fields') {
          setFacLoginError('Please enter your Faculty ID or email and password.');
        } else if (result.reason === 'not_found') {
          setFacLoginError('Faculty account not found. Register as a Faculty Coordinator first.');
        } else if (result.reason === 'wrong_college') {
          const actual = colleges.find((c) => c.id === result.actualCollegeId);
          setFacLoginError(
            `This account belongs to ${actual ? `${actual.name} (${actual.college_code})` : 'another college'}. Please select that college.`
          );
        } else if (result.reason === 'not_approved') {
          setFacLoginError('Your Faculty Coordinator registration is awaiting Admin approval.');
        } else {
          setFacLoginError('Incorrect password. Please try again.');
        }
        setErrorTick((t) => t + 1);
        return;
      }
      onLoginSuccess(
        {
          role: 'faculty',
          student_id: null,
          faculty_id: result.faculty.id,
          email: result.faculty.email,
          display_name: result.faculty.full_name,
          logged_in_at: new Date().toISOString(),
        },
        undefined,
        result.faculty
      );
    } finally {
      setFacLoginBusy(false);
    }
  };

  const handleFacultyRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFacRegError(null);
    setFacRegSuccess(null);
    const check = validateFacultyRegistrationInput(
      {
        faculty_code: facRegCode,
        college_id: activeCollegeSelection,
        full_name: facRegName,
        email: facRegEmail,
        phone: facRegPhone,
        department: facRegDept,
        coordinator_role: facRegRole,
        password: facRegPassword,
      },
      facultyMembers
    );
    if (!check.ok) {
      setFacRegError(check.errors.join(' '));
      setErrorTick((t) => t + 1);
      return;
    }
    setFacRegBusy(true);
    try {
      const salt = generateSalt();
      const hash = await hashPassword(facRegPassword, salt);
      const newFaculty: FacultyMember = {
        id: `fac-${Date.now()}`,
        faculty_code: facRegCode.trim().toUpperCase(),
        college_id: activeCollegeSelection,
        full_name: facRegName.trim(),
        email: facRegEmail.trim().toLowerCase(),
        phone: facRegPhone.trim() || 'Not provided',
        department: facRegDept,
        designation: matchedPreloadedFaculty?.designation,
        office_location: matchedPreloadedFaculty?.office_location,
        employee_id: matchedPreloadedFaculty?.employee_id,
        coordinator_role: facRegRole,
        is_approved: true,
        permissions: {
          canShareInfo: true,
          canCoordinateEvents:
            facRegRole === 'Event Coordinator' || facRegRole === 'Department Coordinator',
          canCheckIn:
            facRegRole === 'Event Coordinator' || facRegRole === 'Department Coordinator',
          canEditStudentPage: false, // Admin decides who can modify the Student Page
          canAddCollegeInfo: true, // Faculty can submit privately; ONLY Admin can view
          canManageStudents: true, // Faculty can add essential student info & see student logins
        },
        password_salt: salt,
        password_hash: hash,
        created_at: new Date().toISOString(),
      };
      onRegisterFaculty(newFaculty, matchedPreloadedFaculty?.id);
      setMatchedPreloadedFaculty(null);
      setFacRegSuccess('Faculty coordinator registered! Signing you into your workspace…');
      onLoginSuccess(
        {
          role: 'faculty',
          student_id: null,
          faculty_id: newFaculty.id,
          email: newFaculty.email,
          display_name: newFaculty.full_name,
          logged_in_at: new Date().toISOString(),
        },
        undefined,
        newFaculty
      );
    } finally {
      setFacRegBusy(false);
    }
  };

  const renderCollegeSelect = (id: string, label: string) => (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
      >
        {label} ({colleges.length} available)
      </label>
      <select
        id={id}
        value={activeCollegeSelection}
        onChange={(e) => {
          setSelectedCollegeId(e.target.value);
          setStudentError(null);
          setFacLoginError(null);
        }}
        className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-slate-100"
      >
        {colleges.map((col) => (
          <option key={col.id} value={col.id}>
            {col.name} ({col.college_code}){col.is_approved ? '' : ' · Pending'}
          </option>
        ))}
      </select>
    </div>
  );

  const renderFacultyAutoFillBanner = () =>
    matchedPreloadedFaculty ? (
      <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 px-3.5 py-2.5 text-xs text-teal-900 dark:text-teal-200 space-y-1">
        <p className="font-semibold flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          Auto-filled from University Faculty Record
        </p>
        <p className="text-[11px] leading-snug">
          {matchedPreloadedFaculty.designation}
          {matchedPreloadedFaculty.office_location ? ` · ${matchedPreloadedFaculty.office_location}` : ''}
          {matchedPreloadedFaculty.employee_id ? ` · ${matchedPreloadedFaculty.employee_id}` : ''}
        </p>
        <p className="text-[10px] font-mono tabular-nums text-teal-700 dark:text-teal-300">
          Pre-loaded: {formatDateTimeDMY(matchedPreloadedFaculty.created_at)} — just create your password below.
        </p>
      </div>
    ) : preloadedFaculty.some((f) => !f.is_registered) ? (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
        <span className="font-medium text-slate-700 dark:text-slate-200">University pre-loaded IDs:</span>
        {preloadedFaculty
          .filter((f) => !f.is_registered)
          .slice(0, 3)
          .map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => applyFacultyAutoFill(f)}
              className="font-mono font-semibold text-teal-700 dark:text-teal-300 hover:underline"
            >
              {f.faculty_code}
            </button>
          ))}
      </div>
    ) : null;

  const renderStudentAutoFillCard = (student: PreloadedStudent | null) => {
    if (!student) return null;
    const col = colleges.find((c) => c.id === student.college_id);
    return (
      <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 p-3.5 text-xs text-teal-950 dark:text-teal-100 space-y-1.5">
        <p className="font-semibold flex items-center gap-1.5 text-teal-800 dark:text-teal-200">
          <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          Auto-filled from {student.added_by_role === 'faculty' ? 'Faculty' : 'College'} Record
        </p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
          <p><span className="text-teal-700/80 dark:text-teal-300/80">Name:</span> <strong>{student.full_name}</strong></p>
          <p><span className="text-teal-700/80 dark:text-teal-300/80">College:</span> <strong>{col?.college_code ?? '—'}</strong></p>
          <p><span className="text-teal-700/80 dark:text-teal-300/80">Dept:</span> {student.department}</p>
          <p>
            <span className="text-teal-700/80 dark:text-teal-300/80">Sem/Sec:</span> Sem {student.current_semester}
            {student.section ? ` · Sec ${student.section}` : ''}
          </p>
          <p className="col-span-2 truncate">
            <span className="text-teal-700/80 dark:text-teal-300/80">Email:</span> {student.email}
          </p>
          <p><span className="text-teal-700/80 dark:text-teal-300/80">Phone:</span> {student.phone}</p>
          {student.roll_number && (
            <p><span className="text-teal-700/80 dark:text-teal-300/80">Roll No:</span> <span className="font-mono">{student.roll_number}</span></p>
          )}
          {student.blood_group && (
            <p><span className="text-teal-700/80 dark:text-teal-300/80">Blood Group:</span> {student.blood_group}</p>
          )}
          {student.guardian_phone && (
            <p><span className="text-teal-700/80 dark:text-teal-300/80">Guardian:</span> {student.guardian_phone}</p>
          )}
        </div>
      </div>
    );
  };

  const renderInstallModal = () => (
    <DownloadCenterModal
      open={installGuideOpen}
      onClose={() => setInstallGuideOpen(false)}
    />
  );

  /* ── PRIVATE ADMIN LOGIN (only via /#admin or secret 5x logo tap) ─────── */
  if (mode === 'admin_private' && adminAccount) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Ambient background orbs */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-indigo-400/20 dark:bg-indigo-600/15 blur-3xl animate-orb-a" />
          <div className="absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-teal-400/20 dark:bg-teal-600/15 blur-3xl animate-orb-b" />
        </div>

        <header className="relative z-10 h-16 px-4 md:px-8 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (window.location.hash === '#admin') {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
              }
              onModeChange('landing');
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center p-4 md:p-8">
          <form
            onSubmit={handlePrivateAdminLogin}
            className="w-full max-w-md rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm p-6 md:p-8 shadow-lg shadow-slate-900/5 dark:shadow-black/30 space-y-5 animate-scale-in"
          >
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-slate-900 dark:bg-indigo-700 flex items-center justify-center text-teal-300 shadow-sm">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold">Owner Admin Sign In</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Private full-access portal for {adminAccount.college_name}
                </p>
              </div>
            </div>

            {adminError && (
              <p
                key={errorTick}
                role="alert"
                className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 animate-shake"
              >
                {adminError}
              </p>
            )}

            <div>
              <label htmlFor="private-admin-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Admin Email
              </label>
              <input
                id="private-admin-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder={adminAccount.email}
                autoComplete="username"
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="private-admin-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Admin Password
              </label>
              <PasswordInput
                id="private-admin-pw"
                value={adminPassword}
                onChange={setAdminPassword}
                placeholder="Enter your admin password"
                autoComplete="current-password"
                size="lg"
                accent="slate"
              />
            </div>

            <button
              type="submit"
              disabled={adminBusy}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold btn-press btn-shimmer disabled:opacity-70"
            >
              {adminBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{adminBusy ? 'Verifying…' : 'Enter Full-Access Admin Dashboard'}</span>
            </button>
          </form>
        </main>
        {renderInstallModal()}
      </div>
    );
  }

  /* ── PUBLIC STUDENT & FACULTY LOGIN/REGISTER SCREEN (NO ADMIN TAB!) ──── */
  if (mode === 'login' && adminAccount) {
    const activeTabIdx = Math.max(0, LOGIN_TAB_ORDER.indexOf(loginTab));
    return (
      <div className="min-h-screen relative overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Ambient background orbs */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-indigo-400/20 dark:bg-indigo-600/15 blur-3xl animate-orb-a" />
          <div className="absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-teal-400/20 dark:bg-teal-600/15 blur-3xl animate-orb-b" />
        </div>

        <header className="relative z-10 h-16 px-4 md:px-8 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between">
          <button
            type="button"
            onClick={() => onModeChange('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallClick}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isInstalled ? 'App Installed' : 'Download App'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center p-4 md:p-8">
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[0.95fr_1.1fr] rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm overflow-hidden shadow-xl shadow-slate-900/5 dark:shadow-black/35 animate-scale-in">
            {/* Left Visual Panel */}
            <div className="hidden lg:flex relative flex-col justify-between p-10 bg-slate-950 text-white overflow-hidden">
              <img
                src={EVENT_IMAGES.hackathon}
                alt="Students collaborating on campus"
                className="absolute inset-0 h-full w-full object-cover opacity-25 transition-transform duration-700 hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl animate-orb-a"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -left-16 h-60 w-60 rounded-full bg-indigo-500/25 blur-3xl animate-orb-b"
              />
              <div className="relative flex items-center gap-2.5 animate-fade-up">
                <div className="h-9 w-9 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm">
                  <GraduationCap className="h-5 w-5 text-teal-600" />
                </div>
                <span className="font-display text-lg font-bold tracking-tight">CampusCore</span>
              </div>
              <div className="relative space-y-4 animate-fade-up stagger-1">
                <h1 className="font-display text-3xl font-bold leading-tight">
                  One campus hub for Students & Faculty Coordinators.
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Students access notices, events, QR tickets, and offline Digital IDs. Faculty Coordinators share updates, run event check-ins, and coordinate cohorts.
                </p>
              </div>
              <div className="relative space-y-2.5 text-xs text-slate-200 animate-fade-up stagger-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-300" />
                  <span>Salted SHA-256 password verification</span>
                </div>
                <div className="flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-teal-300" />
                  <span>Offline Digital Student ID & QR venue passes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-teal-300" />
                  <span>
                    {colleges.length} {colleges.length === 1 ? 'college' : 'colleges'} · {students.length}{' '}
                    {students.length === 1 ? 'student' : 'students'} · {facultyMembers.length}{' '}
                    {facultyMembers.length === 1 ? 'coordinator' : 'coordinators'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Auth Panel — strictly Student & Faculty tabs (no Admin portal exposed) */}
            <div className="p-6 md:p-9 space-y-6">
              <div
                role="tablist"
                aria-label="Account portal"
                className="relative grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
              >
                {/* Sliding active pill indicator on desktop/tablet */}
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute top-1 bottom-1 left-1 rounded-lg bg-white dark:bg-slate-900 shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    width: 'calc((100% - 0.5rem) / 3)',
                    transform: `translate3d(${activeTabIdx * 100}%, 0, 0)`,
                  }}
                />
                {(
                  [
                    { id: 'student', label: 'Student' },
                    { id: 'faculty', label: 'Faculty' },
                    { id: 'faculty_register', label: 'Join Faculty' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={loginTab === t.id}
                    onClick={() => switchLoginTab(t.id)}
                    className={`relative z-10 h-9 rounded-lg text-xs font-semibold transition-colors duration-200 whitespace-nowrap px-2 cursor-pointer ${
                      loginTab === t.id
                        ? 'bg-white sm:bg-transparent dark:bg-slate-900 sm:dark:bg-transparent text-indigo-800 dark:text-indigo-200 shadow-xs sm:shadow-none'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {loginTab === 'student' && (
                <form key="tab-student" onSubmit={handleStudentLogin} className={`space-y-4 ${tabSlideClass}`}>
                  <div>
                    <h2 className="font-display text-xl font-bold">Student Sign In</h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Select your college, then enter your Student ID and password.
                    </p>
                  </div>

                  {renderCollegeSelect('login-student-college', 'Select College')}

                  <div>
                    <label htmlFor="login-student-id" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Student / Enrollment ID
                    </label>
                    <input
                      id="login-student-id"
                      type="text"
                      value={enrollmentInput}
                      onChange={(e) => handleStudentLoginIdChange(e.target.value)}
                      placeholder="e.g. EN2026CS042"
                      autoComplete="username"
                      className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono uppercase outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  {renderStudentAutoFillCard(matchedLoginStudent)}

                  <div>
                    <label htmlFor="login-student-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Password
                    </label>
                    <PasswordInput
                      id="login-student-pw"
                      value={passwordInput}
                      onChange={setPasswordInput}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      size="lg"
                      accent="indigo"
                    />
                  </div>

                  {studentError && (
                    <p
                      key={errorTick}
                      role="alert"
                      className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 animate-shake"
                    >
                      {studentError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={studentBusy}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold btn-press btn-shimmer disabled:opacity-70"
                  >
                    {studentBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>{studentBusy ? 'Verifying…' : 'Log In & Open Content'}</span>
                    {!studentBusy && <ArrowRight className="h-4 w-4" />}
                  </button>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3.5 text-xs text-slate-600 dark:text-slate-300">
                    Demo Student:{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCollegeId('col-1');
                        setEnrollmentInput('EN2026CS042');
                        setPasswordInput('Campus@2026');
                        setStudentError(null);
                      }}
                      className="font-mono font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                    >
                      EN2026CS042
                    </button>{' '}
                    / Campus@2026
                  </div>
                  <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                    Passwords are set &amp; reset exclusively by your Faculty Coordinator or College Admin.
                  </p>
                </form>
              )}

              {loginTab === 'faculty' && (
                <form key="tab-faculty" onSubmit={handleFacultyLogin} className={`space-y-4 ${tabSlideClass}`}>
                  <div>
                    <h2 className="font-display text-xl font-bold">Faculty Coordinator Login</h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Sign in to coordinate events, share resources, and manage updates.
                    </p>
                  </div>

                  {renderCollegeSelect('login-faculty-college', 'Select College')}

                  <div>
                    <label htmlFor="login-fac-id" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Faculty ID or Email
                    </label>
                    <input
                      id="login-fac-id"
                      type="text"
                      value={facIdentifier}
                      onChange={(e) => setFacIdentifier(e.target.value)}
                      placeholder="e.g. FAC-2026-01 or priya.nair@westbridge.edu"
                      autoComplete="username"
                      className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-fac-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Password
                    </label>
                    <PasswordInput
                      id="login-fac-pw"
                      value={facPassword}
                      onChange={setFacPassword}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      size="lg"
                      accent="teal"
                    />
                  </div>

                  {facLoginError && (
                    <p
                      key={errorTick}
                      role="alert"
                      className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 animate-shake"
                    >
                      {facLoginError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={facLoginBusy}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold btn-press btn-shimmer disabled:opacity-70"
                  >
                    {facLoginBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserCheck className="h-4 w-4" />
                    )}
                    <span>{facLoginBusy ? 'Signing in…' : 'Open Coordinator Workspace'}</span>
                  </button>

                  {facultyMembers.some((f) => f.faculty_code === 'FAC-2026-01') && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3.5 text-xs text-slate-600 dark:text-slate-300">
                      Demo Coordinator:{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCollegeId('col-1');
                          setFacIdentifier('FAC-2026-01');
                          setFacPassword('Campus@2026');
                          setFacLoginError(null);
                        }}
                        className="font-mono font-semibold text-teal-700 dark:text-teal-300 hover:underline"
                      >
                        FAC-2026-01
                      </button>{' '}
                      / Campus@2026
                    </div>
                  )}
                </form>
              )}

              {loginTab === 'faculty_register' && (
                <form key="tab-fac-reg" onSubmit={handleFacultyRegister} className={`space-y-3.5 ${tabSlideClass}`}>
                  <div>
                    <h2 className="font-display text-xl font-bold">Faculty Coordinator Registration</h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Register to coordinate events and share notices/info with students. Admin controls Student Page edit access.
                    </p>
                  </div>

                  {renderFacultyAutoFillBanner()}
                  {renderCollegeSelect('reg-faculty-college', 'Select College')}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-fac-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Faculty ID * (auto-fills)
                      </label>
                      <input
                        id="reg-fac-code"
                        type="text"
                        value={facRegCode}
                        onChange={(e) => handleFacultyCodeChange(e.target.value)}
                        placeholder="FAC-2027-01"
                        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-fac-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Full Name *
                      </label>
                      <input
                        id="reg-fac-name"
                        type="text"
                        value={facRegName}
                        onChange={(e) => setFacRegName(e.target.value)}
                        placeholder="Dr. Meera Joshi"
                        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-fac-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Department
                      </label>
                      <select
                        id="reg-fac-dept"
                        value={facRegDept}
                        onChange={(e) => setFacRegDept(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                      >
                        {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-fac-role" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Coordinator Role
                      </label>
                      <select
                        id="reg-fac-role"
                        value={facRegRole}
                        onChange={(e) => setFacRegRole(e.target.value as FacultyCoordinatorRole)}
                        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                      >
                        {COORDINATOR_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-fac-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        College Email *
                      </label>
                      <input
                        id="reg-fac-email"
                        type="email"
                        value={facRegEmail}
                        onChange={(e) => handleFacultyEmailChange(e.target.value)}
                        placeholder="meera.joshi@college.edu"
                        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-fac-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Phone
                      </label>
                      <input
                        id="reg-fac-phone"
                        type="tel"
                        value={facRegPhone}
                        onChange={(e) => setFacRegPhone(e.target.value)}
                        placeholder="+1-555-0188"
                        className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-fac-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Create Password * (min 6 characters)
                    </label>
                    <PasswordInput
                      id="reg-fac-pw"
                      value={facRegPassword}
                      onChange={setFacRegPassword}
                      placeholder="Set your login password"
                      autoComplete="new-password"
                      size="md"
                      accent="teal"
                      showStrength
                    />
                  </div>

                  {facRegError && (
                    <p
                      key={errorTick}
                      role="alert"
                      className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 animate-shake"
                    >
                      {facRegError}
                    </p>
                  )}
                  {facRegSuccess && (
                    <p className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3 py-2 text-xs text-teal-800 dark:text-teal-300 animate-fade-up">
                      {facRegSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={facRegBusy}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold btn-press btn-shimmer disabled:opacity-70"
                  >
                    {facRegBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserCheck className="h-4 w-4" />
                    )}
                    <span>{facRegBusy ? 'Registering…' : 'Register as Faculty Coordinator'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </main>
        {renderInstallModal()}
      </div>
    );
  }

  /* ── STAGE 1: UNIVERSITY ADMIN REGISTRATION ───────────────────────────── */
  if (onboardingStage === 'university_admin') {
    return (
      <div className="min-h-screen relative overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Ambient background orbs */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-32 -left-24 h-80 w-80 rounded-full bg-indigo-400/20 dark:bg-indigo-600/15 blur-3xl animate-orb-a" />
          <div className="absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-teal-400/20 dark:bg-teal-600/15 blur-3xl animate-orb-b" />
        </div>

        <header className="relative z-10 h-16 px-4 md:px-10 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white border border-slate-200 dark:border-white/20 flex items-center justify-center shrink-0">
              <GraduationCap className="h-5 w-5 text-teal-600" />
            </div>
            <span className="font-display text-base font-bold tracking-tight">CampusCore</span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 md:px-10 py-8 md:py-14 space-y-8">
          {/* 3-Step Onboarding Progress Indicator */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs font-semibold animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-700 text-white px-3.5 py-1.5 shadow-sm">
              1. University Admin
            </span>
            <span className="text-slate-300 dark:text-slate-700">→</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 px-3.5 py-1.5">
              2. Faculty Registration
            </span>
            <span className="text-slate-300 dark:text-slate-700">→</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 px-3.5 py-1.5">
              <Lock className="h-3 w-3" /> 3. Student Portal
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_0.98fr] gap-10 items-center">
            <div className="space-y-5 animate-fade-up stagger-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900 px-3 py-1 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Step 1 of 3 · University Admin Setup
              </div>
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.08] [text-wrap:balance]">
                First, register your University Admin account.
              </h1>
              <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                CampusCore unlocks in order: <strong>University Admin first</strong>, then <strong>Faculty Coordinators</strong>, and after that <strong>Students</strong>. Once registered, the public Admin Portal is automatically hidden.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-600 dark:text-slate-300">
                {[
                  { icon: Building2, text: 'Step 1: Register University & Admin (full access)' },
                  { icon: UserCheck, text: 'Step 2: Register Faculty Coordinators' },
                  { icon: GraduationCap, text: 'Step 3: Student Portal unlocks automatically' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.text}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-3.5 space-y-1.5 card-hover-lift"
                    >
                      <Icon className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                      <p className="leading-snug">{item.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleFirstTimeAdminSetup}
              className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm p-6 md:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/35 space-y-3.5 animate-scale-in stagger-2"
            >
              <div>
                <h2 className="font-display text-xl font-bold">University Admin Registration</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Private login link after setup: <code className="font-mono text-indigo-700 dark:text-indigo-300">/#admin</code>
                </p>
              </div>

              {setupError && (
                <p
                  key={errorTick}
                  role="alert"
                  className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 animate-shake"
                >
                  {setupError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_0.65fr] gap-3">
                <div>
                  <label htmlFor="setup-uni-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    University Name *
                  </label>
                  <input
                    id="setup-uni-name"
                    type="text"
                    value={setupUniName}
                    onChange={(e) => setSetupUniName(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="setup-uni-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Uni Code *
                  </label>
                  <input
                    id="setup-uni-code"
                    type="text"
                    value={setupUniCode}
                    onChange={(e) => setSetupUniCode(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="setup-admin-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Admin Full Name *
                  </label>
                  <input
                    id="setup-admin-name"
                    type="text"
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="e.g. Dr. Kavita Sharma"
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="setup-uni-state" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    State / Region
                  </label>
                  <input
                    id="setup-uni-state"
                    type="text"
                    value={setupUniState}
                    onChange={(e) => setSetupUniState(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_0.65fr] gap-3">
                <div>
                  <label htmlFor="setup-college-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Primary College Name *
                  </label>
                  <input
                    id="setup-college-name"
                    type="text"
                    value={setupCollegeName}
                    onChange={(e) => setSetupCollegeName(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="setup-college-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Code *
                  </label>
                  <input
                    id="setup-college-code"
                    type="text"
                    value={setupCollegeCode}
                    onChange={(e) => setSetupCollegeCode(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-admin-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Admin Email *
                </label>
                <input
                  id="setup-admin-email"
                  type="email"
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="admin@university.edu"
                  autoComplete="username"
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="setup-admin-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Password * (min 6)
                  </label>
                  <PasswordInput
                    id="setup-admin-pw"
                    value={setupPassword}
                    onChange={setSetupPassword}
                    placeholder="Create password"
                    autoComplete="new-password"
                    size="md"
                    accent="indigo"
                    showStrength
                  />
                </div>
                <div>
                  <label htmlFor="setup-admin-pw2" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Confirm Password *
                  </label>
                  <PasswordInput
                    id="setup-admin-pw2"
                    value={setupConfirmPassword}
                    onChange={setSetupConfirmPassword}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    size="md"
                    accent="indigo"
                    matchWith={setupPassword}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={setupBusy}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold btn-press btn-shimmer disabled:opacity-70"
              >
                {setupBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>{setupBusy ? 'Setting up…' : 'Register University Admin & Continue'}</span>
                {!setupBusy && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </main>
        {renderInstallModal()}
      </div>
    );
  }

  /* ── STAGE 2: FACULTY REGISTRATION (ADMIN HIDDEN, STUDENT STILL LOCKED) ─ */
  if (onboardingStage === 'faculty') {
    return (
      <div className="min-h-screen relative overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Ambient background orbs */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-teal-400/20 dark:bg-teal-600/15 blur-3xl animate-orb-a" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-indigo-400/20 dark:bg-indigo-600/15 blur-3xl animate-orb-b" />
        </div>

        <header className="relative z-10 h-16 px-4 md:px-10 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between">
          <button
            type="button"
            onClick={handleSecretLogoTap}
            className="flex items-center gap-2.5"
            aria-label="CampusCore Home"
          >
            <div className="h-9 w-9 rounded-xl bg-white border border-slate-200 dark:border-white/20 flex items-center justify-center shrink-0">
              <GraduationCap className="h-5 w-5 text-teal-600" />
            </div>
            <span className="font-display text-base font-bold tracking-tight">CampusCore</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 md:px-10 py-8 md:py-14 space-y-8">
          {/* 3-Step Onboarding Progress Indicator */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs font-semibold animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 px-3.5 py-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" /> 1. University Admin
            </span>
            <span className="text-slate-300 dark:text-slate-700">→</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-600 text-white px-3.5 py-1.5 shadow-sm">
              2. Faculty Registration
            </span>
            <span className="text-slate-300 dark:text-slate-700">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 px-3.5 py-1.5">
              <Lock className="h-3 w-3" /> 3. Student Portal
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-10 items-center">
            <div className="space-y-5 animate-fade-up stagger-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-900 px-3 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-200">
                <UserCheck className="h-3.5 w-3.5" />
                Step 2 of 3 · Register Faculty Coordinator
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1] [text-wrap:balance]">
                Next, register your first Faculty Coordinator.
              </h1>
              <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                <strong>{adminAccount?.university_name ?? 'Your University'}</strong> is registered. Add at least one Faculty Coordinator to coordinate events and share updates—immediately after this step, the <strong>Student Portal unlocks</strong>.
              </p>
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-4 flex items-start gap-3 text-xs text-slate-500 dark:text-slate-400">
                <Lock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    Step 3: Student Portal is locked right now
                  </p>
                  <p className="mt-0.5">
                    It opens automatically as soon as the first Faculty Coordinator completes registration here.
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleFacultyRegister}
              className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm p-6 md:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/35 space-y-3.5 animate-scale-in stagger-2"
            >
              <div>
                <h2 className="font-display text-xl font-bold">Faculty Coordinator Registration</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Register faculty to coordinate events and share information.
                </p>
              </div>

              {renderFacultyAutoFillBanner()}
              {renderCollegeSelect('stage2-faculty-college', 'Select College')}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stage2-fac-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Faculty ID * (auto-fills)
                  </label>
                  <input
                    id="stage2-fac-code"
                    type="text"
                    value={facRegCode}
                    onChange={(e) => handleFacultyCodeChange(e.target.value)}
                    placeholder="FAC-2027-01"
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="stage2-fac-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="stage2-fac-name"
                    type="text"
                    value={facRegName}
                    onChange={(e) => setFacRegName(e.target.value)}
                    placeholder="Dr. Priya Nair"
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stage2-fac-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Department
                  </label>
                  <select
                    id="stage2-fac-dept"
                    value={facRegDept}
                    onChange={(e) => setFacRegDept(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  >
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="stage2-fac-role" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Coordinator Role
                  </label>
                  <select
                    id="stage2-fac-role"
                    value={facRegRole}
                    onChange={(e) => setFacRegRole(e.target.value as FacultyCoordinatorRole)}
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  >
                    {COORDINATOR_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stage2-fac-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    College Email *
                  </label>
                  <input
                    id="stage2-fac-email"
                    type="email"
                    value={facRegEmail}
                    onChange={(e) => handleFacultyEmailChange(e.target.value)}
                    placeholder="priya@college.edu"
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="stage2-fac-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Phone
                  </label>
                  <input
                    id="stage2-fac-phone"
                    type="tel"
                    value={facRegPhone}
                    onChange={(e) => setFacRegPhone(e.target.value)}
                    placeholder="+1-555-0188"
                    className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm outline-none transition-all duration-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="stage2-fac-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Create Password * (min 6 characters)
                </label>
                <PasswordInput
                  id="stage2-fac-pw"
                  value={facRegPassword}
                  onChange={setFacRegPassword}
                  placeholder="Set login password"
                  autoComplete="new-password"
                  size="md"
                  accent="teal"
                  showStrength
                />
              </div>

              {facRegError && (
                <p
                  key={errorTick}
                  role="alert"
                  className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 animate-shake"
                >
                  {facRegError}
                </p>
              )}

              <button
                type="submit"
                disabled={facRegBusy}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold btn-press btn-shimmer disabled:opacity-70"
              >
                {facRegBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                <span>{facRegBusy ? 'Registering…' : 'Register Faculty & Unlock Student Portal'}</span>
              </button>
            </form>
          </div>
        </main>
        {renderInstallModal()}
      </div>
    );
  }

  /* ── PUBLIC HOME PAGE (AFTER ADMIN REGISTERED — NO ADMIN PORTAL SHOWN!) ── */
  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Navbar: Student & Faculty only — Admin Portal is hidden */}
      <header className="sticky top-0 z-30 h-16 px-4 md:px-10 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={handleSecretLogoTap}
            className="flex items-center gap-2 shrink-0"
            aria-label="CampusCore Home"
          >
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-white border border-slate-200 dark:border-white/20 flex items-center justify-center shrink-0">
              <GraduationCap className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-teal-600" />
            </div>
            <span className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
              CampusCore
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
            <a href="#how-it-works" className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
              How It Works
            </a>
            <a href="#public-events" className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
              Events
            </a>
            <a href="#download-app" className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
              Download
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => openLoginWithTab('faculty')}
              className="hidden sm:inline-flex h-9 px-3 items-center rounded-lg border border-teal-200 dark:border-teal-800 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 whitespace-nowrap"
            >
              Faculty
            </button>
            <button
              type="button"
              onClick={() => openLoginWithTab('student')}
              className="h-9 px-3 sm:px-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 btn-press"
            >
              <span>Student Login</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — Prominent Student & Faculty Cards (NO Admin Portal shown!) */}
      <section className="max-w-6xl mx-auto px-4 md:px-10 pt-8 pb-12 md:pt-14 md:pb-20 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-10 items-center">
        <div className="space-y-5">
          <div className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-teal-700 dark:text-teal-300 animate-fade-up">
            Cross-Platform Campus App · Android · iOS · Desktop · Web
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.08] text-slate-900 dark:text-slate-100 [text-wrap:balance] animate-fade-up stagger-1">
            Your campus events, notices, and digital ID in one place.
          </h1>
          <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl animate-fade-up stagger-2">
            Sign in as a <strong>Student</strong> to access events and notices, or join as a <strong>Faculty Coordinator</strong> to share resources and coordinate campus activities.
          </p>

          {/* Student & Faculty Portal Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 animate-fade-up stagger-3">
            {/* Student Card */}
            <div className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-900/80 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3 shadow-xs card-hover-lift">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Student
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    College, ID & Password
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                Open notices, faculty updates, register for events, get QR tickets, and access your Digital ID.
              </p>
              <button
                type="button"
                onClick={() => openLoginWithTab('student')}
                className="w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold btn-press"
              >
                <span>Student Login</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Passwords managed by Faculty &amp; Admin
              </p>
            </div>

            {/* Faculty Coordinator Card */}
            <div className="rounded-2xl border-2 border-teal-200 dark:border-teal-900/80 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3 shadow-xs card-hover-lift">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-950/70 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Faculty
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Coordinator & Info Sharing
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                Coordinate events, publish notices & study resources, and check in attendees.
              </p>
              <button
                type="button"
                onClick={() => openLoginWithTab('faculty')}
                className="w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold btn-press"
              >
                <span>Faculty Login</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openLoginWithTab('faculty_register')}
                className="text-[11px] font-medium text-teal-700 dark:text-teal-300 hover:underline text-center"
              >
                Register as Coordinator
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 animate-fade-up stagger-4">
            <button
              type="button"
              onClick={handleInstallClick}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 btn-press"
            >
              <Download className="h-4 w-4" />
              <span>{isInstalled ? 'App Installed' : isIOS ? 'Install on iOS' : 'Download App'}</span>
            </button>
          </div>
        </div>

        {/* Hero Photography Stack */}
        <div className="relative grid grid-cols-2 gap-4 animate-fade-up stagger-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-indigo-500/15 via-teal-400/10 to-indigo-400/15 blur-2xl animate-aura-pulse"
          />
          <div className="relative space-y-4 animate-float-slow">
            <img
              src={EVENT_IMAGES.hackathon}
              alt="Students building at the annual campus hackathon"
              className="w-full h-56 md:h-64 object-cover rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
            />
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 card-hover-lift">
              <p className="text-2xl font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                {students.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pre-loaded Students</p>
            </div>
          </div>
          <div className="relative space-y-4 pt-6 animate-float-alt">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-indigo-950 text-white p-4 card-hover-lift">
              <p className="text-2xl font-bold font-mono tabular-nums text-teal-300">
                {facultyMembers.length}
              </p>
              <p className="text-xs text-indigo-200">
                {facultyMembers.length === 1 ? 'Faculty Coordinator' : 'Faculty Coordinators'}
              </p>
            </div>
            <img
              src={EVENT_IMAGES.cultural}
              alt="Evening amphitheater cultural showcase"
              className="w-full h-56 md:h-64 object-cover rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
            />
          </div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-6xl mx-auto px-4 md:px-10 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Enrolled Students', value: students.length, icon: Users },
            { label: 'Affiliated Colleges', value: colleges.length, icon: Building2 },
            { label: 'Active Events', value: events.length, icon: CalendarDays },
            { label: 'Published Notices', value: notices.length, icon: CheckCircle2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-center gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {item.value}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 md:px-10 py-14 space-y-8">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            Simple Campus Flow
          </p>
          <h2 className="mt-1 font-display text-2xl md:text-3xl font-bold tracking-tight">
            How to get started
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Select Your College',
              desc: 'Students and Faculty choose their college from the live list configured by the institution.',
            },
            {
              step: '02',
              title: 'Sign In or Join as Faculty',
              desc: 'Students sign in with Student ID & password. Faculty Coordinators register to coordinate events and share updates.',
            },
            {
              step: '03',
              title: 'Stay Connected Offline',
              desc: 'Access tiered Notice Boards, shared faculty resources, 1-click event registration, and offline Digital QR IDs.',
            },
          ].map((s) => (
            <div
              key={s.step}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 card-hover-lift"
            >
              <span className="inline-flex h-8 px-2.5 items-center rounded-lg bg-indigo-50 dark:bg-indigo-950/70 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                STEP {s.step}
              </span>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {s.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Public Events Preview */}
      <section id="public-events" className="max-w-6xl mx-auto px-4 md:px-10 py-6 pb-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              Live Campus Preview
            </p>
            <h2 className="mt-1 font-display text-2xl md:text-3xl font-bold tracking-tight">
              Upcoming events
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openLoginWithTab('student')}
            className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:underline inline-flex items-center gap-1"
          >
            Sign in to register <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredEvents.map((ev) => (
            <article
              key={ev.id}
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col card-hover-lift"
            >
              <div className="overflow-hidden">
                <img
                  src={ev.banner_image_url}
                  alt={ev.title}
                  className="h-44 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col gap-2">
                <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                  {ev.category} · {ev.department_tag}
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {ev.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-auto pt-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{ev.venue}</span>
                </p>
                <button
                  type="button"
                  onClick={() => openLoginWithTab('student')}
                  className="mt-3 h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-800 dark:hover:bg-indigo-950/50 transition-colors"
                >
                  Log In to Register
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Download CTA Banner (No Admin Portal button!) */}
      <section id="download-app" className="max-w-6xl mx-auto px-4 md:px-10 pb-16">
        <div className="rounded-3xl bg-slate-900 dark:bg-indigo-950 text-white p-8 md:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              Install CampusCore on every device
            </h2>
            <p className="text-sm text-indigo-100/85 leading-relaxed">
              Works offline across Android, iOS, Windows, macOS, Linux, and Web. Faculty Coordinators can register to share announcements, study guides, and coordinate events.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="h-11 px-5 inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-semibold btn-press"
            >
              <Download className="h-4 w-4" />
              <span>{isInstalled ? 'Installed' : 'Download App'}</span>
            </button>
            <button
              type="button"
              onClick={() => openLoginWithTab('faculty_register')}
              className="h-11 px-5 rounded-xl border border-white/25 hover:bg-white/10 text-sm font-semibold btn-press"
            >
              Join as Faculty
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 px-4 md:px-10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>CampusCore · Cross-Platform University Platform</span>
          <span>Android · iOS · Windows · macOS · Linux · Web</span>
        </div>
      </footer>

      {renderInstallModal()}
    </div>
  );
};
