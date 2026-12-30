import React, { useState } from 'react';
import { PasswordInput } from './PasswordInput';
import {
  Check,
  Clock,
  Copy,
  KeyRound,
  Lock,
  PenSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AdminAccount,
  College,
  FacultyCoordinatorRole,
  FacultyMember,
  FacultyPermissions,
  PreloadedFaculty,
  StudentPageConfig,
  StudentPageEditorMode,
} from '../types/campus';
import {
  formatDateTimeDMY,
  formatStudentWelcome,
  generateSalt,
  hashPassword,
  validateFacultyRegistrationInput,
  validatePreloadedFacultyInput,
} from '../utils/campusLogic';

const COORDINATOR_ROLES: FacultyCoordinatorRole[] = [
  'Event Coordinator',
  'Notice & Info Coordinator',
  'Department Coordinator',
  'General Faculty',
];

const DEPARTMENTS = ['Computer Science', 'Electronics', 'Data Science', 'Mechanical', 'Civil', 'Design'];

interface FacultyManagementViewProps {
  facultyMembers: FacultyMember[];
  preloadedFaculty: PreloadedFaculty[];
  colleges: College[];
  adminName: string;
  onAddPreloadedFaculty: (entry: PreloadedFaculty) => void;
  onDeletePreloadedFaculty: (id: string) => void;
  onAddFaculty: (faculty: FacultyMember) => void;
  onToggleApprove: (facultyId: string) => void;
  onUpdatePermissions: (facultyId: string, patch: Partial<FacultyPermissions>) => void;
  onDeleteFaculty: (facultyId: string) => void;
  onResetPassword: (facultyId: string, salt: string, hash: string) => void;
}

export const FacultyManagementView: React.FC<FacultyManagementViewProps> = ({
  facultyMembers,
  preloadedFaculty,
  colleges,
  adminName,
  onAddPreloadedFaculty,
  onDeletePreloadedFaculty,
  onAddFaculty,
  onToggleApprove,
  onUpdatePermissions,
  onDeleteFaculty,
  onResetPassword,
}) => {
  const [fullName, setFullName] = useState('');
  const [facultyCode, setFacultyCode] = useState('');
  const [collegeId, setCollegeId] = useState(colleges[0]?.id ?? '');
  const [department, setDepartment] = useState('Computer Science');
  const [coordinatorRole, setCoordinatorRole] = useState<FacultyCoordinatorRole>('Event Coordinator');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [canEditStudentPage, setCanEditStudentPage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [resetPw, setResetPw] = useState('');

  // Pre-load Faculty Essential Info (Auto-Fill on Registration)
  const [pfCollegeId, setPfCollegeId] = useState(colleges[0]?.id ?? '');
  const [pfCode, setPfCode] = useState('');
  const [pfName, setPfName] = useState('');
  const [pfEmail, setPfEmail] = useState('');
  const [pfPhone, setPfPhone] = useState('');
  const [pfDept, setPfDept] = useState('Computer Science');
  const [pfDesignation, setPfDesignation] = useState('Assistant Professor');
  const [pfRole, setPfRole] = useState<FacultyCoordinatorRole>('Event Coordinator');
  const [pfOffice, setPfOffice] = useState('');
  const [pfEmpId, setPfEmpId] = useState('');
  const [pfError, setPfError] = useState<string | null>(null);
  const [pfSuccess, setPfSuccess] = useState<string | null>(null);

  const handleAddPreloaded = (e: React.FormEvent) => {
    e.preventDefault();
    setPfError(null);
    setPfSuccess(null);
    const check = validatePreloadedFacultyInput(
      {
        college_id: pfCollegeId,
        faculty_code: pfCode,
        full_name: pfName,
        email: pfEmail,
        phone: pfPhone,
        department: pfDept,
        designation: pfDesignation,
        coordinator_role: pfRole,
      },
      preloadedFaculty,
      facultyMembers
    );
    if (!check.ok) {
      setPfError(check.errors.join(' '));
      return;
    }
    const entry: PreloadedFaculty = {
      id: `pfac-${Date.now()}`,
      college_id: pfCollegeId,
      faculty_code: pfCode.trim().toUpperCase(),
      full_name: pfName.trim(),
      email: pfEmail.trim().toLowerCase(),
      phone: pfPhone.trim() || 'Not provided',
      department: pfDept,
      designation: pfDesignation.trim(),
      coordinator_role: pfRole,
      office_location: pfOffice.trim() || undefined,
      employee_id: pfEmpId.trim().toUpperCase() || undefined,
      is_registered: false,
      added_by_name: adminName,
      created_at: new Date().toISOString(),
    };
    onAddPreloadedFaculty(entry);
    setPfSuccess(`Saved ${entry.full_name} (${entry.faculty_code}). Their details will auto-fill when they register.`);
    setPfCode('');
    setPfName('');
    setPfEmail('');
    setPfPhone('');
    setPfOffice('');
    setPfEmpId('');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFacultyRegistrationInput(
      {
        faculty_code: facultyCode,
        college_id: collegeId,
        full_name: fullName,
        email,
        phone,
        department,
        coordinator_role: coordinatorRole,
        password,
      },
      facultyMembers
    );
    if (!check.ok) {
      setError(check.errors.join(' '));
      return;
    }
    setError(null);
    const salt = generateSalt();
    const hash = await hashPassword(password, salt);
    onAddFaculty({
      id: `fac-${Date.now()}`,
      faculty_code: facultyCode.trim().toUpperCase(),
      college_id: collegeId,
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim() || 'Not provided',
      department,
      coordinator_role: coordinatorRole,
      is_approved: true,
      permissions: {
        canShareInfo: true,
        canCoordinateEvents: coordinatorRole === 'Event Coordinator' || coordinatorRole === 'Department Coordinator',
        canCheckIn: coordinatorRole === 'Event Coordinator' || coordinatorRole === 'Department Coordinator',
        canEditStudentPage,
        canAddCollegeInfo: true,
        canManageStudents: true,
      },
      password_salt: salt,
      password_hash: hash,
      created_at: new Date().toISOString(),
    });
    setFullName('');
    setFacultyCode('');
    setEmail('');
    setPhone('');
    setPassword('');
    setCanEditStudentPage(false);
  };

  const handleSaveReset = async (facultyId: string) => {
    if (resetPw.length < 6) {
      setError('Reset password must be at least 6 characters.');
      return;
    }
    setError(null);
    const salt = generateSalt();
    const hash = await hashPassword(resetPw, salt);
    onResetPassword(facultyId, salt, hash);
    setResetId(null);
    setResetPw('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Faculty & Coordinator Access Management
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Approve faculty accounts, assign coordinator duties, and decide exactly who can share info, run check-ins, or modify the Student Page.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}

      {/* Pre-load Faculty Essential Info (Auto-Fill on Faculty Registration) */}
      <section className="rounded-2xl border border-teal-200/80 dark:border-teal-900/70 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-teal-100 dark:bg-teal-950 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Pre-load Faculty Essential Info (Auto-Fill on Registration)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add faculty details here so when a faculty member enters their Faculty ID or Email during registration, their important & essential information auto-fills automatically.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-3 py-1 text-xs font-semibold font-mono tabular-nums text-teal-800 dark:text-teal-300">
            {preloadedFaculty.length} pre-loaded
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_1fr] gap-6 items-start">
          <form onSubmit={handleAddPreloaded} className="space-y-3">
            {pfError && (
              <p role="alert" className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {pfError}
              </p>
            )}
            {pfSuccess && (
              <p role="status" className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3 py-2 text-xs text-teal-800 dark:text-teal-200">
                {pfSuccess}
              </p>
            )}

            <div>
              <label htmlFor="pf-college" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                College *
              </label>
              <select
                id="pf-college"
                value={pfCollegeId}
                onChange={(e) => setPfCollegeId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.college_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Faculty ID / Code *
                </label>
                <input
                  id="pf-code"
                  type="text"
                  value={pfCode}
                  onChange={(e) => setPfCode(e.target.value)}
                  placeholder="FAC-2027-08"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label htmlFor="pf-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Full Name *
                </label>
                <input
                  id="pf-name"
                  type="text"
                  value={pfName}
                  onChange={(e) => setPfName(e.target.value)}
                  placeholder="Dr. Anjali Deshmukh"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  College Email *
                </label>
                <input
                  id="pf-email"
                  type="email"
                  value={pfEmail}
                  onChange={(e) => setPfEmail(e.target.value)}
                  placeholder="anjali@college.edu"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pf-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Phone Number
                </label>
                <input
                  id="pf-phone"
                  type="tel"
                  value={pfPhone}
                  onChange={(e) => setPfPhone(e.target.value)}
                  placeholder="+1-555-0322"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="pf-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Department
                </label>
                <select
                  id="pf-dept"
                  value={pfDept}
                  onChange={(e) => setPfDept(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                >
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pf-designation" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Designation *
                </label>
                <input
                  id="pf-designation"
                  type="text"
                  value={pfDesignation}
                  onChange={(e) => setPfDesignation(e.target.value)}
                  placeholder="Associate Professor"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pf-role" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Coordinator Role
                </label>
                <select
                  id="pf-role"
                  value={pfRole}
                  onChange={(e) => setPfRole(e.target.value as FacultyCoordinatorRole)}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm"
                >
                  {COORDINATOR_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-office" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Office / Cabin (optional)
                </label>
                <input
                  id="pf-office"
                  type="text"
                  value={pfOffice}
                  onChange={(e) => setPfOffice(e.target.value)}
                  placeholder="Block C · Room 208"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pf-empid" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Employee ID (optional)
                </label>
                <input
                  id="pf-empid"
                  type="text"
                  value={pfEmpId}
                  onChange={(e) => setPfEmpId(e.target.value)}
                  placeholder="EMP-WIT-215"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase"
                />
              </div>
            </div>

            <button
              type="submit"
              className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 btn-press"
            >
              <Plus className="h-4 w-4" />
              <span>Save Faculty Essential Info</span>
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                University Pre-loaded Faculty Roster ({preloadedFaculty.length})
              </p>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[360px] overflow-y-auto">
              {preloadedFaculty.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No pre-loaded faculty entries yet. Add one on the left for registration auto-fill.
                </p>
              ) : (
                preloadedFaculty.map((pf) => {
                  const col = colleges.find((c) => c.id === pf.college_id);
                  return (
                    <div key={pf.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {pf.full_name}
                          </p>
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {pf.faculty_code}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                              pf.is_registered
                                ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                                : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {pf.is_registered ? 'Registered' : 'Ready for Auto-Fill'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {pf.designation} · {pf.department} · {col?.college_code ?? 'Unassigned'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {pf.email} · {pf.phone}
                          {pf.office_location ? ` · ${pf.office_location}` : ''}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-slate-400">
                          <Clock className="h-3 w-3" />
                          Added: {formatDateTimeDMY(pf.created_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePreloadedFaculty(pf.id)}
                        aria-label={`Remove pre-loaded faculty ${pf.full_name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[0.85fr_1.15fr] gap-6 items-start">
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300">
              <Users className="h-4.5 w-4.5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Add Faculty Coordinator
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-fac-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Faculty ID *
              </label>
              <input
                id="admin-fac-code"
                type="text"
                value={facultyCode}
                onChange={(e) => setFacultyCode(e.target.value)}
                placeholder="FAC-2026-02"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="admin-fac-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Full Name *
              </label>
              <input
                id="admin-fac-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Prof. Amit Verma"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-fac-college" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              College *
            </label>
            <select
              id="admin-fac-college"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.college_code})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-fac-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Department
              </label>
              <select
                id="admin-fac-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="admin-fac-role" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Coordinator Role
              </label>
              <select
                id="admin-fac-role"
                value={coordinatorRole}
                onChange={(e) => setCoordinatorRole(e.target.value as FacultyCoordinatorRole)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {COORDINATOR_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-fac-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Email *
              </label>
              <input
                id="admin-fac-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="faculty@college.edu"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-fac-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Password * (min 6)
              </label>
              <PasswordInput
                id="admin-fac-pw"
                value={password}
                onChange={setPassword}
                placeholder="Set login password"
                autoComplete="new-password"
                size="md"
                accent="indigo"
                showStrength
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={canEditStudentPage}
              onChange={(e) => setCanEditStudentPage(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            <span>Allow this coordinator to modify the Student Page</span>
          </label>

          <button
            type="submit"
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800 btn-press"
          >
            <Plus className="h-4 w-4" />
            <span>Add & Approve Faculty</span>
          </button>
        </form>

        {/* Registered Faculty List with Live Permission Toggles */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Faculty Directory & Permissions ({facultyMembers.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {facultyMembers.map((fac) => {
              const col = colleges.find((c) => c.id === fac.college_id);
              return (
                <div key={fac.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {fac.full_name}{' '}
                        <span className="font-mono text-xs font-normal text-slate-500">({fac.faculty_code})</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {fac.coordinator_role} · {fac.department} · {col ? col.college_code : 'Unassigned'} · {fac.email}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleApprove(fac.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                          fac.is_approved
                            ? 'bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800'
                            : 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                        }`}
                      >
                        {fac.is_approved ? 'Approved' : 'Approve Now'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetId(resetId === fac.id ? null : fac.id);
                          setResetPw('');
                        }}
                        aria-label={`Reset password for ${fac.full_name}`}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFaculty(fac.id)}
                        aria-label={`Delete ${fac.full_name}`}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {resetId === fac.id && (
                    <div className="flex flex-wrap items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
                      <div className="flex-1 min-w-[180px]">
                        <PasswordInput
                          id={`reset-fac-pw-${fac.id}`}
                          value={resetPw}
                          onChange={setResetPw}
                          placeholder="New password (min 6)"
                          autoComplete="new-password"
                          size="sm"
                          accent="indigo"
                          showStrength
                          ariaLabel={`New password for ${fac.full_name}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveReset(fac.id)}
                        className="h-8 px-3 rounded-md bg-indigo-700 text-white text-xs font-medium"
                      >
                        Save PW
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 pt-1">
                    {(
                      [
                        { key: 'canShareInfo', label: 'Share Info' },
                        { key: 'canManageStudents', label: 'Students & Logins' },
                        { key: 'canAddCollegeInfo', label: 'College Info' },
                        { key: 'canCoordinateEvents', label: 'Events' },
                        { key: 'canCheckIn', label: 'Check-In' },
                        { key: 'canEditStudentPage', label: 'Edit Student Page' },
                        { key: 'canManageFacultyPasswords', label: 'Faculty PW' },
                      ] as const
                    ).map((perm) => (
                      <label
                        key={perm.key}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700/80 px-2.5 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <input
                          type="checkbox"
                          checked={
                            perm.key === 'canAddCollegeInfo' || perm.key === 'canManageStudents'
                              ? fac.permissions[perm.key] !== false
                              : Boolean(fac.permissions[perm.key])
                          }
                          onChange={(e) => onUpdatePermissions(fac.id, { [perm.key]: e.target.checked })}
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                        <span className="truncate">{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

interface StudentPageEditorViewProps {
  config: StudentPageConfig;
  isAdmin: boolean;
  editorName: string;
  editorRole: 'admin' | 'faculty';
  facultyMembers: FacultyMember[];
  onSaveConfig: (next: StudentPageConfig) => void;
  onUpdateFacultyPermission: (facultyId: string, canEditStudentPage: boolean) => void;
}

export const StudentPageEditorView: React.FC<StudentPageEditorViewProps> = ({
  config,
  isAdmin,
  editorName,
  editorRole,
  facultyMembers,
  onSaveConfig,
  onUpdateFacultyPermission,
}) => {
  const [draft, setDraft] = useState<StudentPageConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      ...draft,
      last_updated_by: editorName,
      last_updated_role: editorRole,
      last_updated_at: new Date().toISOString(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const accentBorder =
    draft.accent_theme === 'teal'
      ? 'border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30'
      : draft.accent_theme === 'slate'
      ? 'border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/50'
      : 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30';

  const modeOptions: Array<{ value: StudentPageEditorMode; label: string; desc: string }> = [
    {
      value: 'admin_only',
      label: 'Admin Only',
      desc: 'Only the primary Admin can modify the Student Page. Faculty coordinators are view-only.',
    },
    {
      value: 'selected_faculty',
      label: 'Admin + Selected Faculty',
      desc: 'Only Admin and the specific Faculty members checked below can edit the Student Page.',
    },
    {
      value: 'approved_faculty',
      label: 'Admin + All Approved Faculty',
      desc: 'Every approved Faculty Coordinator can update the Student Page layout and banner.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Student Page Editor & Access Control
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Customize what students see immediately after signing in.{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Last updated by {config.last_updated_by} ({config.last_updated_role === 'admin' ? 'Admin' : 'Faculty'}) on{' '}
              {new Date(config.last_updated_at).toLocaleString()}.
            </span>
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300">
            <Check className="h-3.5 w-3.5" />
            Saved & live for all students
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300">
              <PenSquare className="h-4.5 w-4.5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Customize Student Home Content
            </h3>
          </div>

          <div>
            <label htmlFor="sp-heading" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Welcome Heading (supports {'{name}'} and {'{college}'})
            </label>
            <input
              id="sp-heading"
              type="text"
              value={draft.welcome_heading}
              onChange={(e) => setDraft({ ...draft, welcome_heading: e.target.value })}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="sp-subtitle" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Welcome Subtitle
            </label>
            <textarea
              id="sp-subtitle"
              rows={2}
              value={draft.welcome_subtitle}
              onChange={(e) => setDraft({ ...draft, welcome_subtitle: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Show Pinned Announcement Banner
              </span>
              <input
                type="checkbox"
                checked={draft.pinned_banner_enabled}
                onChange={(e) => setDraft({ ...draft, pinned_banner_enabled: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
            {draft.pinned_banner_enabled && (
              <input
                id="sp-banner"
                type="text"
                value={draft.pinned_banner_text}
                onChange={(e) => setDraft({ ...draft, pinned_banner_text: e.target.value })}
                placeholder="Pinned notice shown at the top of every Student Page…"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Banner Accent Theme
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['indigo', 'teal', 'slate'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDraft({ ...draft, accent_theme: t })}
                  className={`h-10 rounded-lg border text-xs font-semibold capitalize transition-colors ${
                    draft.accent_theme === t
                      ? t === 'teal'
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : t === 'slate'
                        ? 'border-slate-700 bg-slate-800 text-white'
                        : 'border-indigo-700 bg-indigo-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Visible Sections on Student Page
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  { key: 'show_notice_board', label: 'Notice Board Feed' },
                  { key: 'show_shared_info', label: 'Faculty Shared Info Feed' },
                  { key: 'show_events', label: 'Campus Events Tab' },
                  { key: 'show_tickets', label: 'My Tickets Tab' },
                  { key: 'show_id_card', label: 'Digital Student ID Tab' },
                  { key: 'show_utilities', label: 'Student Utilities Tab' },
                ] as const
              ).map((sec) => (
                <label
                  key={sec.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <span>{sec.label}</span>
                  <input
                    type="checkbox"
                    checked={draft[sec.key]}
                    onChange={(e) => setDraft({ ...draft, [sec.key]: e.target.checked })}
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="h-11 px-6 inline-flex items-center gap-2 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800 btn-press"
          >
            <Check className="h-4 w-4" />
            <span>Save Student Page Changes</span>
          </button>
        </form>

        {/* Live Preview + Who Can Modify Controls */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Live Student Page Preview
            </p>
            {draft.pinned_banner_enabled && draft.pinned_banner_text.trim() && (
              <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 ${accentBorder}`}>
                {draft.pinned_banner_text}
              </div>
            )}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
              <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                {formatStudentWelcome(draft.welcome_heading, 'Maya', 'Westbridge Institute')}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {draft.welcome_subtitle}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {draft.show_notice_board && <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[10px] font-medium">Notices</span>}
                {draft.show_shared_info && <span className="rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 px-2 py-1 text-[10px] font-medium">Faculty Info</span>}
                {draft.show_events && <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[10px] font-medium">Events</span>}
                {draft.show_tickets && <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[10px] font-medium">Tickets</span>}
                {draft.show_id_card && <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[10px] font-medium">Digital ID</span>}
                {draft.show_utilities && <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[10px] font-medium">Utilities</span>}
              </div>
            </div>
          </section>

          {/* WHO CAN MODIFY THIS STUDENT PAGE (Admin controlled) */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-700 dark:text-indigo-300" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Who Can Modify This Student Page?
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Students are always read-only. Admin always has full control. Choose whether Faculty Coordinators can edit this page:
            </p>

            {isAdmin ? (
              <>
                <div className="space-y-2">
                  {modeOptions.map((opt) => (
                    <label
                      key={opt.value}
                      className={`block rounded-xl border p-3 cursor-pointer transition-colors ${
                        draft.editor_mode === opt.value
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="editor_mode"
                          checked={draft.editor_mode === opt.value}
                          onChange={() => {
                            const updated = { ...draft, editor_mode: opt.value };
                            setDraft(updated);
                            onSaveConfig({
                              ...updated,
                              last_updated_by: editorName,
                              last_updated_role: 'admin',
                              last_updated_at: new Date().toISOString(),
                            });
                          }}
                          className="accent-indigo-600"
                        />
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {opt.label}
                        </span>
                      </div>
                      <p className="mt-1 pl-5 text-[11px] text-slate-500 dark:text-slate-400">
                        {opt.desc}
                      </p>
                    </label>
                  ))}
                </div>

                {draft.editor_mode === 'selected_faculty' && (
                  <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Select Faculty Members Allowed to Edit
                    </p>
                    {facultyMembers.map((fac) => (
                      <label
                        key={fac.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs cursor-pointer"
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-medium text-slate-900 dark:text-slate-100">{fac.full_name}</span>
                          <span className="text-slate-400"> · {fac.coordinator_role}</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={fac.permissions.canEditStudentPage}
                          onChange={(e) => onUpdateFacultyPermission(fac.id, e.target.checked)}
                          className="h-4 w-4 accent-indigo-600 shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 p-3 text-xs text-teal-800 dark:text-teal-300">
                <p className="font-semibold flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5" />
                  Authorized Faculty Editor
                </p>
                <p className="mt-1">
                  Admin granted you permission to update Student Page content. Only Admin can change who has edit access.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

interface AdminSettingsViewProps {
  adminAccount: AdminAccount;
  onResetAppSetup: () => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  adminAccount,
  onResetAppSetup,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const privateUrl = `${window.location.origin}/#admin`;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(privateUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some sandbox frames
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Admin Account & Private Portal Access
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Because the primary Admin is registered, the public Admin Portal button is hidden from the Home Page.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300">
            <Lock className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Your Private Admin Sign-In Link
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bookmark this link to open the Admin login screen anytime after logging out.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <code className="flex-1 min-w-[220px] rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2.5 text-xs font-mono text-indigo-800 dark:text-indigo-300 overflow-x-auto">
            {privateUrl}
          </code>
          <button
            type="button"
            onClick={copyUrl}
            className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5">
            <p className="text-slate-400">Registered Admin</p>
            <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{adminAccount.full_name}</p>
            <p className="text-slate-500 dark:text-slate-400">{adminAccount.email}</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5">
            <p className="text-slate-400">Primary Institution</p>
            <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{adminAccount.college_name}</p>
            <p className="font-mono text-slate-500 dark:text-slate-400">{adminAccount.college_code}</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/50 dark:bg-amber-950/20 p-6 space-y-3">
        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300">
          <RefreshCw className="h-4 w-4" />
          <h3 className="text-sm font-semibold">Reset First-Time Admin Setup</h3>
        </div>
        <p className="text-xs text-amber-800/90 dark:text-amber-200/80 leading-relaxed">
          Re-opens the first-time Admin registration screen on the Home Page by clearing the registered Admin account (students, colleges, events, and notices stay safe).
        </p>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg border border-amber-400 text-amber-900 dark:text-amber-200 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Admin Registration</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetAppSetup();
              }}
              className="h-9 px-4 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
            >
              Confirm Reset & Sign Out
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
