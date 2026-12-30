import React, { useMemo, useState } from 'react';
import { PasswordInput } from './PasswordInput';
import {
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Lock,
  Megaphone,
  PenSquare,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  ActiveSection,
  CampusEvent,
  College,
  CollegeInfoCategory,
  CollegeInfoEntry,
  FacultyMember,
  Notice,
  PreloadedStudent,
  SharedResource,
  StudentLoginEvent,
  StudentPageConfig,
} from '../types/campus';
import {
  canChangeFacultyPassword,
  canChangeStudentPassword,
  canManageStudentRoster,
  canModifyStudentPage,
  canSubmitCollegeInfo,
  computeStudentLoginStats,
  filterStudentLoginRecords,
  formatDateTimeDMY,
  generateSalt,
  hashPassword,
  validateCollegeInfoInput,
  validateEssentialStudentInput,
} from '../utils/campusLogic';

interface FacultyOverviewViewProps {
  faculty: FacultyMember;
  college: College;
  events: CampusEvent[];
  notices: Notice[];
  sharedResources: SharedResource[];
  students: PreloadedStudent[];
  studentPageConfig: StudentPageConfig;
  facultyMembers?: FacultyMember[];
  onResetFacultyPassword?: (facultyId: string, salt: string, hash: string) => void;
  onNavigate: (section: ActiveSection) => void;
}

export const FacultyOverviewView: React.FC<FacultyOverviewViewProps> = ({
  faculty,
  college,
  events,
  notices,
  sharedResources,
  students,
  studentPageConfig,
  facultyMembers = [],
  onResetFacultyPassword,
  onNavigate,
}) => {
  const canEditStudentPage = canModifyStudentPage('faculty', faculty, studentPageConfig);
  const canManageStudents = canManageStudentRoster('faculty', faculty);
  const canManageOtherFacPw = faculty.is_approved && faculty.permissions.canManageFacultyPasswords === true;
  const myResources = sharedResources.filter((r) => r.author_name === faculty.full_name);
  const loginStats = useMemo(
    () => computeStudentLoginStats(students, faculty.college_id),
    [students, faculty.college_id]
  );

  // Faculty Password Management state
  const [targetFacId, setTargetFacId] = useState(faculty.id);
  const [newFacPw, setNewFacPw] = useState('');
  const [confirmFacPw, setConfirmFacPw] = useState('');
  const [facPwError, setFacPwError] = useState('');
  const [facPwSuccess, setFacPwSuccess] = useState('');
  const [facPwBusy, setFacPwBusy] = useState(false);

  const manageableFaculty = useMemo(() => {
    if (!canManageOtherFacPw) return [faculty];
    const sameCollege = facultyMembers.filter((f) => f.college_id === faculty.college_id);
    if (!sameCollege.some((f) => f.id === faculty.id)) return [faculty, ...sameCollege];
    return sameCollege;
  }, [canManageOtherFacPw, faculty, facultyMembers]);

  const handleFacultyPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFacPwError('');
    setFacPwSuccess('');
    if (!onResetFacultyPassword) return;
    if (!canChangeFacultyPassword('faculty', faculty, targetFacId)) {
      setFacPwError('You do not have permission to change this faculty password.');
      return;
    }
    if (newFacPw.length < 6) {
      setFacPwError('New password must be at least 6 characters.');
      return;
    }
    if (newFacPw !== confirmFacPw) {
      setFacPwError('Passwords do not match.');
      return;
    }
    setFacPwBusy(true);
    try {
      const salt = generateSalt();
      const hash = await hashPassword(newFacPw, salt);
      onResetFacultyPassword(targetFacId, salt, hash);
      const targetName =
        manageableFaculty.find((f) => f.id === targetFacId)?.full_name ?? faculty.full_name;
      setNewFacPw('');
      setConfirmFacPw('');
      setFacPwSuccess(`Password updated for ${targetName}.`);
    } finally {
      setFacPwBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
            {faculty.designation ? `${faculty.designation} · ` : ''}
            {faculty.coordinator_role} · {faculty.department} · {college.name} ({college.college_code})
          </p>
          <h2 className="mt-1.5 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome, {faculty.full_name}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Coordinate campus events, add student essential info for login auto-fill, monitor student logins, and share updates assigned by your Admin.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          {canManageStudents && (
            <button
              type="button"
              onClick={() => onNavigate('faculty_students')}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800 transition-colors btn-press"
            >
              <Users className="h-4 w-4" />
              <span>Students & Logins</span>
            </button>
          )}
          {faculty.permissions.canShareInfo && (
            <button
              type="button"
              onClick={() => onNavigate('faculty_share')}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors btn-press"
            >
              <Share2 className="h-4 w-4" />
              <span>Share Info</span>
            </button>
          )}
          {faculty.permissions.canCoordinateEvents && (
            <button
              type="button"
              onClick={() => onNavigate('faculty_events')}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Events</span>
            </button>
          )}
          {canSubmitCollegeInfo('faculty', faculty) && (
            <button
              type="button"
              onClick={() => onNavigate('faculty_college_info')}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Lock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>College Info</span>
            </button>
          )}
          {canEditStudentPage && (
            <button
              type="button"
              onClick={() => onNavigate('student_page_editor')}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-sm font-medium hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
            >
              <PenSquare className="h-4 w-4" />
              <span>Edit Student Page</span>
            </button>
          )}
        </div>
      </section>

      {/* Active Coordinator Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Students Logged In', value: `${loginStats.loggedInCount} / ${loginStats.total}`, sub: `${loginStats.totalLoginSessions} total logins` },
          { label: 'Active Events', value: events.length, sub: 'Campus calendar' },
          { label: 'My Shared Updates', value: myResources.length, sub: `${sharedResources.length} total items` },
          { label: 'Published Notices', value: notices.length, sub: 'Multi-tier feed' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
              {stat.value}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Permissions Matrix Granted by Admin */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <ShieldCheck className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your Coordinator Permissions (Managed by Admin)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {[
            { label: 'Share Info & Notices', allowed: faculty.permissions.canShareInfo },
            { label: 'Students & Logins', allowed: canManageStudents },
            { label: 'Submit College Info', allowed: canSubmitCollegeInfo('faculty', faculty) },
            { label: 'Coordinate Events', allowed: faculty.permissions.canCoordinateEvents },
            { label: 'QR Attendance Check-In', allowed: faculty.permissions.canCheckIn },
            { label: 'Modify Student Page', allowed: canEditStudentPage },
            { label: 'Faculty Passwords', allowed: canManageOtherFacPw },
          ].map((perm) => (
            <div
              key={perm.label}
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-2 ${
                perm.allowed
                  ? 'border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{perm.label}</span>
              <span
                className={`text-[11px] font-semibold ${
                  perm.allowed ? 'text-teal-700 dark:text-teal-300' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {perm.allowed ? 'Allowed' : 'Restricted'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Faculty Password Management (Faculty & Admin Only) */}
      {onResetFacultyPassword && faculty.is_approved && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-700 dark:text-indigo-300">
                <KeyRound className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Password Management
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {canManageOtherFacPw
                    ? 'Change your password or reset passwords for college faculty. Student passwords can be reset in Students & Logins.'
                    : 'Only Faculty and Admin can change passwords. Update your own password here or reset student passwords in Students & Logins.'}
                </p>
              </div>
            </div>
            {canManageStudents && (
              <button
                type="button"
                onClick={() => onNavigate('faculty_students')}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 whitespace-nowrap"
              >
                Reset Student Passwords
              </button>
            )}
          </div>

          <form onSubmit={handleFacultyPasswordChange} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
            {canManageOtherFacPw && (
              <div className="md:col-span-3">
                <label htmlFor="fac-pw-target" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Faculty Account
                </label>
                <select
                  id="fac-pw-target"
                  value={targetFacId}
                  onChange={(e) => {
                    setTargetFacId(e.target.value);
                    setFacPwError('');
                    setFacPwSuccess('');
                  }}
                  className="w-full max-w-md h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                >
                  {manageableFaculty.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.full_name} ({f.faculty_code}){f.id === faculty.id ? ' — You' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="fac-self-pw-new" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                New Password (min 6)
              </label>
              <PasswordInput
                id="fac-self-pw-new"
                value={newFacPw}
                onChange={setNewFacPw}
                placeholder="Enter new password"
                autoComplete="new-password"
                size="md"
                accent="indigo"
                showStrength
              />
            </div>

            <div>
              <label htmlFor="fac-self-pw-confirm" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Confirm Password
              </label>
              <PasswordInput
                id="fac-self-pw-confirm"
                value={confirmFacPw}
                onChange={setConfirmFacPw}
                placeholder="Repeat new password"
                autoComplete="new-password"
                size="md"
                accent="indigo"
                matchWith={newFacPw}
              />
            </div>

            <div className="md:pt-[22px]">
              <button
                type="submit"
                disabled={facPwBusy}
                className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors disabled:opacity-60"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>{facPwBusy ? 'Updating…' : 'Update Password'}</span>
              </button>
            </div>
          </form>

          {facPwError && (
            <p role="alert" className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {facPwError}
            </p>
          )}
          {facPwSuccess && (
            <p role="status" className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/40 px-3 py-2 text-xs text-teal-800 dark:text-teal-300">
              {facPwSuccess}
            </p>
          )}
        </section>
      )}

      {/* Recent Shared Information */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Information Shared with Students
          </h3>
          {faculty.permissions.canShareInfo && (
            <button
              type="button"
              onClick={() => onNavigate('faculty_share')}
              className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
            >
              Share new update
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {sharedResources.slice(0, 4).map((res) => (
            <div key={res.id} className="px-6 py-4 flex items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                  {res.category} · {res.department}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{res.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{res.content}</p>
              </div>
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {res.author_name}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

interface ShareInfoViewProps {
  resources: SharedResource[];
  colleges: College[];
  defaultCollegeId: string;
  authorName: string;
  authorRole: 'admin' | 'faculty';
  defaultDepartment?: string;
  onShareResource: (resource: SharedResource) => void;
  onDeleteResource: (resourceId: string) => void;
  onPublishQuickNotice?: (notice: Notice) => void;
}

const RESOURCE_CATEGORIES: SharedResource['category'][] = [
  'Announcement',
  'Event Brief',
  'Study Material',
  'Schedule',
  'Resource Link',
];

export const ShareInfoHubView: React.FC<ShareInfoViewProps> = ({
  resources,
  colleges,
  defaultCollegeId,
  authorName,
  authorRole,
  defaultDepartment = 'All Departments',
  onShareResource,
  onDeleteResource,
  onPublishQuickNotice,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SharedResource['category']>('Announcement');
  const [collegeId, setCollegeId] = useState(defaultCollegeId || colleges[0]?.id || '');
  const [department, setDepartment] = useState(defaultDepartment);
  const [content, setContent] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [alsoSendNotice, setAlsoSendNotice] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<'All' | SharedResource['category']>('All');

  const filtered = useMemo(
    () => (filterCat === 'All' ? resources : resources.filter((r) => r.category === filterCat)),
    [resources, filterCat]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || content.trim().length < 8) {
      setError('Please enter a clear title and message (at least 8 characters).');
      return;
    }
    const cleanLink = linkUrl.trim();
    if (cleanLink && !/^https?:\/\//i.test(cleanLink)) {
      setError('Resource link must start with https:// or http://');
      return;
    }
    setError(null);

    const newItem: SharedResource = {
      id: `res-${Date.now()}`,
      college_id: collegeId || colleges[0]?.id || 'col-1',
      department: department.trim() || 'All Departments',
      title: title.trim(),
      category,
      content: content.trim(),
      link_url: cleanLink || undefined,
      author_name: authorName,
      author_role: authorRole,
      created_at: new Date().toISOString(),
    };
    onShareResource(newItem);

    if (alsoSendNotice && onPublishQuickNotice) {
      onPublishQuickNotice({
        id: `nt-${Date.now()}`,
        sender_role: department === 'All Departments' ? 'college' : 'department',
        university_id: 'uni-1',
        college_id: newItem.college_id,
        department: department === 'All Departments' ? null : department,
        title: `[${category}] ${newItem.title}`,
        content: newItem.content + (newItem.link_url ? `\n\nLink: ${newItem.link_url}` : ''),
        priority: category === 'Schedule' ? 'urgent' : 'normal',
        author_name: `${authorName} (${authorRole === 'admin' ? 'Admin' : 'Coordinator'})`,
        created_at: new Date().toISOString(),
        read_by: [],
      });
    }

    setTitle('');
    setContent('');
    setLinkUrl('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[0.95fr_1.05fr] gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-teal-100 dark:bg-teal-950 flex items-center justify-center text-teal-700 dark:text-teal-300">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Share Information with Students
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Publish study materials, event briefs, schedules, or external resource links.
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="share-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            Title *
          </label>
          <input
            id="share-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Lab Assessment Schedule & Guidelines"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="share-category" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Category
            </label>
            <select
              id="share-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as SharedResource['category'])}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="share-college" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Target College
            </label>
            <select
              id="share-college"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.college_code})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="share-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Department
            </label>
            <select
              id="share-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              {['All Departments', 'Computer Science', 'Electronics', 'Data Science', 'Mechanical', 'Civil', 'Design'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="share-link" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Optional Link (https://)
            </label>
            <input
              id="share-link"
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="share-content" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            Details / Information *
          </label>
          <textarea
            id="share-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the coordinator instructions, schedule, or study info to share…"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm resize-y"
          />
        </div>

        {onPublishQuickNotice && (
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={alsoSendNotice}
              onChange={(e) => setAlsoSendNotice(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <Megaphone className="h-3.5 w-3.5 text-teal-600" />
            <span>Also push this update to the Student Notice Board</span>
          </label>
        )}

        <button
          type="submit"
          className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors btn-press"
        >
          <Plus className="h-4 w-4" />
          <span>Share Update</span>
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Shared Information Feed ({filtered.length})
          </h3>
          <select
            aria-label="Filter shared category"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value as 'All' | SharedResource['category'])}
            className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
          >
            <option value="All">All Categories</option>
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[560px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No shared items in this category yet.
            </div>
          ) : (
            filtered.map((res) => {
              const col = colleges.find((c) => c.id === res.college_id);
              const canDelete = authorRole === 'admin' || res.author_name === authorName;
              return (
                <article key={res.id} className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-teal-700 dark:text-teal-300">
                        {res.category} · {res.department}
                        {col ? ` · ${col.college_code}` : ''}
                      </p>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {res.title}
                      </h4>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteResource(res.id)}
                        aria-label={`Remove ${res.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {res.content}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-teal-500" />
                      {res.author_name} ({res.author_role === 'admin' ? 'Admin' : 'Faculty'}) ·{' '}
                      {new Date(res.created_at).toLocaleDateString()}
                    </span>
                    {res.link_url && (
                      <a
                        href={res.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-indigo-700 dark:text-indigo-300 hover:underline"
                      >
                        Open link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};

const PRIVATE_COLLEGE_INFO_CATEGORIES: CollegeInfoCategory[] = [
  'Profile',
  'Facilities',
  'Departments',
  'Accreditation',
  'Contacts',
  'Compliance',
  'General',
];

export const FacultyCollegeInfoSubmitView: React.FC<{
  faculty: FacultyMember;
  colleges: College[];
  onSubmitCollegeInfo: (entry: CollegeInfoEntry) => void;
}> = ({ faculty, colleges, onSubmitCollegeInfo }) => {
  const [collegeId, setCollegeId] = useState(faculty.college_id || colleges[0]?.id || '');
  const [category, setCategory] = useState<CollegeInfoCategory>('Facilities');
  const [title, setTitle] = useState('');
  const [contact, setContact] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<{ title: string; timestamp: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateCollegeInfoInput({
      college_id: collegeId,
      title,
      category,
      details,
    });
    if (!check.ok) {
      setError(check.errors.join(' '));
      return;
    }

    const nowIso = new Date().toISOString();
    const submittedTitle = title.trim();
    onSubmitCollegeInfo({
      id: `cinfo-${Date.now()}`,
      college_id: collegeId,
      title: submittedTitle,
      category,
      details: details.trim(),
      contact_or_location: contact.trim() || undefined,
      added_by_id: faculty.id,
      added_by_name: faculty.full_name,
      added_by_role: 'faculty',
      added_by_code: faculty.faculty_code,
      created_at: nowIso,
    });

    setLastReceipt({ title: submittedTitle, timestamp: nowIso });
    setTitle('');
    setContact('');
    setDetails('');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200">
        <Lock className="h-4 w-4 text-indigo-700 dark:text-indigo-300 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Admin-Only Private Directory</p>
          <p className="mt-0.5 leading-relaxed">
            You can submit college information directly to the University Admin. Once sent, <strong>only Admin can access and view</strong> all submitted college information records (with exact Date / Month / Year & Time).
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-teal-100 dark:bg-teal-950 flex items-center justify-center text-teal-700 dark:text-teal-300">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Submit College Information to Admin
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recorded under {faculty.full_name} ({faculty.faculty_code})
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        {lastReceipt && (
          <div role="status" className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 px-4 py-3 text-xs text-teal-900 dark:text-teal-200 space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Submitted privately to Admin
            </p>
            <p>
              <strong>{lastReceipt.title}</strong> was sent. Only Admin can view the full record directory.
            </p>
            <p className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px] text-teal-800 dark:text-teal-300">
              <Clock className="h-3 w-3" />
              Timestamp: {formatDateTimeDMY(lastReceipt.timestamp)}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="fac-cinfo-college" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              College *
            </label>
            <select
              id="fac-cinfo-college"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.college_code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="fac-cinfo-category" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Category
            </label>
            <select
              id="fac-cinfo-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CollegeInfoCategory)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            >
              {PRIVATE_COLLEGE_INFO_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="fac-cinfo-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            Title *
          </label>
          <input
            id="fac-cinfo-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Updated Computer Lab Capacity"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
        </div>

        <div>
          <label htmlFor="fac-cinfo-contact" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            Contact / Location (optional)
          </label>
          <input
            id="fac-cinfo-contact"
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Building B, Room 204 / Ext 118"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
          />
        </div>

        <div>
          <label htmlFor="fac-cinfo-details" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            College Information Details *
          </label>
          <textarea
            id="fac-cinfo-details"
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Provide official college details for Admin review…"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm resize-y"
          />
        </div>

        <button
          type="submit"
          className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors btn-press"
        >
          <Lock className="h-4 w-4" />
          <span>Submit Privately to Admin</span>
        </button>
      </form>
    </div>
  );
};

const DEPARTMENTS_LIST = ['Computer Science', 'Electronics', 'Data Science', 'Mechanical', 'Civil', 'Design'];
const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const FacultyStudentRosterAndLoginsView: React.FC<{
  faculty: FacultyMember;
  colleges: College[];
  students: PreloadedStudent[];
  loginEvents: StudentLoginEvent[];
  onAddStudent: (student: PreloadedStudent) => void;
  onResetStudentPassword?: (studentId: string, salt: string, hash: string) => void;
}> = ({ faculty, colleges, students, loginEvents, onAddStudent, onResetStudentPassword }) => {
  const [activeTab, setActiveTab] = useState<'logins' | 'add'>('logins');
  const [collegeFilter, setCollegeFilter] = useState<string>(faculty.college_id || 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'logged_in' | 'not_logged_in'>('all');
  const [search, setSearch] = useState('');

  // Student Password Reset Modal (Faculty & Admin Only)
  const canResetStudentPw = canChangeStudentPassword('faculty', faculty) && Boolean(onResetStudentPassword);
  const [resetTarget, setResetTarget] = useState<PreloadedStudent | null>(null);
  const [resetPw, setResetPw] = useState('');
  const [resetConfirmPw, setResetConfirmPw] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  const handleSaveStudentPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !onResetStudentPassword) return;
    if (!canChangeStudentPassword('faculty', faculty)) {
      setResetError('You do not have permission to change student passwords.');
      return;
    }
    if (resetPw.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    if (resetPw !== resetConfirmPw) {
      setResetError('Passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      const salt = generateSalt();
      const hash = await hashPassword(resetPw, salt);
      onResetStudentPassword(resetTarget.id, salt, hash);
      setSuccessMsg(`Password updated for ${resetTarget.full_name} (${resetTarget.enrollment_no}).`);
      setResetTarget(null);
      setResetPw('');
      setResetConfirmPw('');
      setResetError('');
    } finally {
      setResetBusy(false);
    }
  };

  // Add Student Essential Info Form
  const [collegeId, setCollegeId] = useState(faculty.college_id || colleges[0]?.id || '');
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(faculty.department || 'Computer Science');
  const [semester, setSemester] = useState(1);
  const [batchYear, setBatchYear] = useState(2027);
  const [section, setSection] = useState('A');
  const [rollNumber, setRollNumber] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const stats = useMemo(
    () => computeStudentLoginStats(students, collegeFilter),
    [students, collegeFilter]
  );

  const filteredStudents = useMemo(
    () =>
      filterStudentLoginRecords(students, {
        collegeId: collegeFilter,
        status: statusFilter,
        search,
      }),
    [students, collegeFilter, statusFilter, search]
  );

  const filteredLoginEvents = useMemo(
    () =>
      loginEvents
        .filter((ev) => collegeFilter === 'all' || ev.college_id === collegeFilter)
        .slice(0, 12),
    [loginEvents, collegeFilter]
  );

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSuccessMsg(null);
    const check = validateEssentialStudentInput(
      {
        college_id: collegeId,
        enrollment_no: enrollmentNo,
        full_name: fullName,
        email,
        phone,
        department,
        current_semester: Number(semester),
        batch_year: Number(batchYear),
        password,
      },
      students
    );
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      let salt: string | undefined;
      let hash: string | undefined;
      if (password.trim().length >= 6) {
        salt = generateSalt();
        hash = await hashPassword(password.trim(), salt);
      }
      const nowIso = new Date().toISOString();
      const created: PreloadedStudent = {
        id: `stu-${Date.now()}`,
        college_id: collegeId,
        enrollment_no: enrollmentNo.trim().toUpperCase(),
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || 'Not provided',
        department,
        current_semester: Number(semester),
        batch_year: Number(batchYear) || 2027,
        section: section.trim().toUpperCase() || undefined,
        roll_number: rollNumber.trim().toUpperCase() || undefined,
        blood_group: bloodGroup || undefined,
        guardian_phone: guardianPhone.trim() || undefined,
        address: address.trim() || undefined,
        added_by_name: faculty.full_name,
        added_by_role: 'faculty',
        added_at: nowIso,
        login_count: 0,
        is_registered: Boolean(hash),
        password_salt: salt,
        password_hash: hash,
      };
      onAddStudent(created);
      setSuccessMsg(
        `Saved ${created.full_name} (${created.enrollment_no}) on ${formatDateTimeDMY(nowIso)}. ${
          hash
            ? 'Student can sign in immediately and all essential info will auto-fill.'
            : 'Use Set PW in the Login Tracker to assign their password before first sign-in.'
        }`
      );
      setEnrollmentNo('');
      setFullName('');
      setEmail('');
      setPhone('');
      setRollNumber('');
      setBloodGroup('');
      setGuardianPhone('');
      setAddress('');
      setPassword('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Student Essential Info & Login Tracker
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Add important & essential student information for automatic fill-in on login, and see exactly how many students and who logged in.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('logins')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'logins'
                ? 'bg-white dark:bg-slate-900 text-indigo-800 dark:text-indigo-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Login Tracker ({stats.loggedInCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('add')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'add'
                ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Add Student Info
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Students', value: stats.total, sub: 'On roster', accent: 'text-slate-900 dark:text-slate-100' },
          { label: 'Students Logged In', value: stats.loggedInCount, sub: 'Unique students', accent: 'text-teal-700 dark:text-teal-300' },
          { label: 'Total Login Sessions', value: stats.totalLoginSessions, sub: 'Cumulative sign-ins', accent: 'text-indigo-700 dark:text-indigo-300' },
          { label: 'Not Logged In Yet', value: stats.notLoggedInCount, sub: 'Awaiting first login', accent: 'text-amber-700 dark:text-amber-300' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className={`mt-1 text-2xl font-bold font-mono tabular-nums ${kpi.accent}`}>
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {activeTab === 'add' && (
        <form
          onSubmit={handleAddStudent}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-teal-100 dark:bg-teal-950 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
              <UserPlus className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Student Important & Essential Information
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saved under {faculty.full_name} ({faculty.faculty_code}). These fields auto-fill when the student logs in. Set or reset passwords from the Login Tracker.
              </p>
            </div>
          </div>

          {errors.length > 0 && (
            <div role="alert" className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              {errors.join(' ')}
            </div>
          )}

          {successMsg && (
            <div role="status" className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-4 py-3 text-xs text-teal-900 dark:text-teal-200 flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="fstu-college" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                College *
              </label>
              <select
                id="fstu-college"
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.college_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fstu-id" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Enrollment / Student ID *
              </label>
              <input
                id="fstu-id"
                type="text"
                value={enrollmentNo}
                onChange={(e) => setEnrollmentNo(e.target.value)}
                placeholder="EN2027CS201"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="fstu-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Full Name *
              </label>
              <input
                id="fstu-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Patel"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="fstu-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                College Email *
              </label>
              <input
                id="fstu-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav.patel@westbridge.edu"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fstu-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Mobile / Phone
              </label>
              <input
                id="fstu-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1-555-0412"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fstu-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Department
              </label>
              <select
                id="fstu-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {DEPARTMENTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="fstu-sem" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Sem
                </label>
                <input
                  id="fstu-sem"
                  type="number"
                  min={1}
                  max={12}
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="fstu-sec" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Section
                </label>
                <input
                  id="fstu-sec"
                  type="text"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  placeholder="A"
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm uppercase"
                />
              </div>
              <div>
                <label htmlFor="fstu-batch" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Batch
                </label>
                <input
                  id="fstu-batch"
                  type="number"
                  min={2020}
                  max={2035}
                  value={batchYear}
                  onChange={(e) => setBatchYear(Number(e.target.value))}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="fstu-roll" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Roll Number (optional)
              </label>
              <input
                id="fstu-roll"
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="CS-201"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="fstu-blood" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Blood Group (optional)
              </label>
              <select
                id="fstu-blood"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg || 'none'} value={bg}>{bg || 'Not specified'}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="fstu-guardian" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Guardian / Emergency Phone
              </label>
              <input
                id="fstu-guardian"
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="+1-555-0999"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fstu-address" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Address / Hostel Block (optional)
              </label>
              <input
                id="fstu-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="North Hostel, Room 214"
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fstu-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Initial Password (optional, min 6)
              </label>
              <PasswordInput
                id="fstu-pw"
                value={password}
                onChange={setPassword}
                placeholder="Set password now or use Reset PW"
                autoComplete="new-password"
                size="md"
                accent="teal"
                showStrength
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors btn-press"
          >
            <Plus className="h-4 w-4" />
            <span>{saving ? 'Saving…' : 'Save Student Essential Info'}</span>
          </button>
        </form>
      )}

      {activeTab === 'logins' && (
        <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_0.65fr] gap-6 items-start">
          {/* Who Logged In Roster Table */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Student Login Status ({filteredStudents.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('add')}
                  className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Student</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or ID…"
                    aria-label="Search students"
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <select
                  aria-label="Filter by college"
                  value={collegeFilter}
                  onChange={(e) => setCollegeFilter(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
                >
                  <option value="all">All Colleges</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.college_code})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by login status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'logged_in' | 'not_logged_in')}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
                >
                  <option value="all">All Students</option>
                  <option value="logged_in">Logged In Only</option>
                  <option value="not_logged_in">Not Logged In Yet</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Dept / Sem</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Password</th>
                    <th className="px-4 py-3 font-semibold text-right">Logins</th>
                    <th className="px-4 py-3 font-semibold">Last Login</th>
                    {canResetStudentPw && <th className="px-4 py-3 font-semibold text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={canResetStudentPw ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                        No students matched your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((stu) => {
                      const hasLoggedIn = (stu.login_count ?? 0) > 0 || Boolean(stu.last_login_at);
                      const col = colleges.find((c) => c.id === stu.college_id);
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">{stu.full_name}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {stu.enrollment_no}
                              {col ? ` · ${col.college_code}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {stu.department}
                            <p className="text-[11px] text-slate-400">
                              Sem {stu.current_semester}
                              {stu.section ? ` · Sec ${stu.section}` : ''}
                              {stu.roll_number ? ` · ${stu.roll_number}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                                hasLoggedIn
                                  ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {hasLoggedIn ? 'Logged In' : 'Not Logged In'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={
                                stu.password_hash
                                  ? 'text-teal-700 dark:text-teal-300 font-medium'
                                  : 'text-amber-700 dark:text-amber-300 font-medium'
                              }
                            >
                              {stu.password_hash ? 'Set' : 'Needs PW'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                            {stu.login_count ?? 0}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {stu.last_login_at ? formatDateTimeDMY(stu.last_login_at) : '—'}
                          </td>
                          {canResetStudentPw && (
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(stu);
                                  setResetPw('');
                                  setResetConfirmPw('');
                                  setResetError('');
                                }}
                                aria-label={`${stu.password_hash ? 'Reset' : 'Set'} password for ${stu.full_name}`}
                                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <KeyRound className="h-3 w-3" />
                                <span>{stu.password_hash ? 'Reset PW' : 'Set PW'}</span>
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Login Activity Log */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Student Sign-Ins
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Exact Date / Month / Year & Time
              </p>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[460px] overflow-y-auto">
              {filteredLoginEvents.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No student logins recorded yet for this college.
                </p>
              ) : (
                filteredLoginEvents.map((ev) => (
                  <div key={ev.id} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {ev.student_name}
                      </p>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        {ev.enrollment_no}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ev.department} · Sem {ev.semester}
                      {ev.section ? ` · Sec ${ev.section}` : ''}
                    </p>
                    <p className="inline-flex items-center gap-1 font-mono tabular-nums text-[10px] text-teal-700 dark:text-teal-300">
                      <Clock className="h-3 w-3" />
                      {formatDateTimeDMY(ev.login_at)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fac-reset-stu-pw-title"
          onClick={() => setResetTarget(null)}
        >
          <form
            onSubmit={handleSaveStudentPasswordReset}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <div>
              <h3 id="fac-reset-stu-pw-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {resetTarget.password_hash ? 'Reset' : 'Set'} Password for {resetTarget.full_name}
              </h3>
              <p className="mt-1 text-xs font-mono text-teal-700 dark:text-teal-300">
                {resetTarget.enrollment_no} · Authorized Faculty Action
              </p>
            </div>
            <div>
              <label htmlFor="fac-reset-stu-pw-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                New Password (min. 6 characters)
              </label>
              <PasswordInput
                id="fac-reset-stu-pw-input"
                value={resetPw}
                onChange={setResetPw}
                placeholder="Enter new password"
                autoComplete="new-password"
                size="md"
                accent="teal"
                showStrength
              />
            </div>
            <div>
              <label htmlFor="fac-reset-stu-pw-confirm" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Confirm Password
              </label>
              <PasswordInput
                id="fac-reset-stu-pw-confirm"
                value={resetConfirmPw}
                onChange={setResetConfirmPw}
                placeholder="Repeat new password"
                autoComplete="new-password"
                size="md"
                accent="teal"
                matchWith={resetPw}
              />
            </div>
            {resetError && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
                {resetError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetBusy}
                className="h-9 px-4 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 disabled:opacity-60"
              >
                {resetBusy ? 'Saving…' : 'Save Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};


