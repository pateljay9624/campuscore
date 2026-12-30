import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Plus,
  QrCode,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { PasswordInput } from './PasswordInput';
import type {
  CampusEvent,
  College,
  CustomFieldType,
  CustomFormField,
  EventCategory,
  EventRegistration,
  Notice,
  NoticePriority,
  PreloadedStudent,
} from '../types/campus';
import {
  autoMapStudentColumns,
  buildRegistrationsCsv,
  computeAnalytics,
  formatDateTimeDMY,
  generateSalt,
  hashPassword,
  mapRowsToStudents,
  parseCsvRows,
  validateNewStudentInput,
} from '../utils/campusLogic';
import { EVENT_IMAGES, SAMPLE_BULK_CSV } from '../data/seedData';

/* 1. Admin Analytics Dashboard */
export const AdminDashboardView: React.FC<{
  students: PreloadedStudent[];
  events: CampusEvent[];
  registrations: EventRegistration[];
  notices: Notice[];
  onQuickNavigate: (section: 'students' | 'events_admin' | 'attendance') => void;
}> = ({ students, events, registrations, notices, onQuickNavigate }) => {
  const stats = useMemo(
    () => computeAnalytics(students, events, registrations, notices),
    [students, events, registrations, notices]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">College Admin Analytics</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live overview of pre-loaded students, event participation, notice delivery, and venue attendance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickNavigate('students')}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Import Students CSV
          </button>
          <button
            type="button"
            onClick={() => onQuickNavigate('events_admin')}
            className="h-9 px-3.5 rounded-lg bg-indigo-700 text-white text-xs font-medium hover:bg-indigo-800 whitespace-nowrap"
          >
            Create Event
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {[
          { label: 'Total Students', value: stats.totalStudents, sub: `${stats.registeredAccounts} signed in` },
          { label: 'Active Events', value: stats.activeEvents, sub: 'Across campus' },
          { label: 'Notices Sent', value: stats.noticesSent, sub: 'Multi-tier feed' },
          { label: 'Total Registrations', value: stats.totalRegistrations, sub: `${stats.checkedInCount} checked in` },
          { label: 'Attendance Rate', value: `${stats.attendanceRate}%`, sub: 'Verified QR scans' },
        ].map((kpi, idx) => (
          <div
            key={kpi.label}
            className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 ${
              idx === 4 ? 'col-span-2 md:col-span-1' : ''
            }`}
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Department Participation Chart */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Department-Wise Participation</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active event registrations compared against pre-loaded cohort size.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onQuickNavigate('attendance')}
            className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
          >
            Open live roster
          </button>
        </div>

        <div className="space-y-4">
          {stats.departmentParticipation.map((row) => (
            <div key={row.department} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">{row.department}</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {row.registrations} {row.registrations === 1 ? 'reg' : 'regs'} · {row.students} {row.students === 1 ? 'student' : 'students'}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-700 dark:bg-indigo-500 transition-all duration-300"
                  style={{ width: `${Math.max(row.registrations > 0 ? 12 : 0, row.sharePct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* 2. Dynamic Student Management & Bulk CSV Onboarding */
export const StudentOnboardingView: React.FC<{
  students: PreloadedStudent[];
  collegeId: string;
  colleges?: College[];
  onImportStudents: (incoming: PreloadedStudent[]) => void;
  onResetStudentPassword?: (studentId: string, salt: string, hash: string) => void;
}> = ({ students, collegeId, colleges = [], onImportStudents, onResetStudentPassword }) => {
  const [csvText, setCsvText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [importMessage, setImportMessage] = useState('');

  // Manual single-student form state
  const [selectedCollegeId, setSelectedCollegeId] = useState(collegeId);
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [semester, setSemester] = useState(1);
  const [batchYear, setBatchYear] = useState(2027);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [addErrors, setAddErrors] = useState<string[]>([]);
  const [addSuccess, setAddSuccess] = useState('');
  const [adding, setAdding] = useState(false);

  // Inline password reset state
  const [resetTarget, setResetTarget] = useState<PreloadedStudent | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetStatus, setResetStatus] = useState('');

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pw = 'Ccp@';
    for (let i = 0; i < 6; i++) {
      pw += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(pw);
  };

  const handleAddSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddErrors([]);
    setAddSuccess('');
    const validation = validateNewStudentInput(
      {
        enrollment_no: enrollmentNo,
        full_name: fullName,
        department,
        current_semester: Number(semester),
        batch_year: Number(batchYear),
        email,
        phone,
        password,
      },
      students
    );
    if (!validation.ok) {
      setAddErrors(validation.errors);
      return;
    }

    setAdding(true);
    try {
      const salt = generateSalt();
      const hash = await hashPassword(password, salt);
      const cleanId = enrollmentNo.trim().toUpperCase();
      const created: PreloadedStudent = {
        id: `stu-${Date.now()}`,
        college_id: selectedCollegeId || collegeId,
        enrollment_no: cleanId,
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || 'Not provided',
        department,
        current_semester: Number(semester),
        batch_year: Number(batchYear) || 2027,
        is_registered: true,
        password_salt: salt,
        password_hash: hash,
      };
      onImportStudents([created]);
      setAddSuccess(
        `Added ${created.full_name} (${created.enrollment_no}). They can now log in from the Home Page using their Student ID and password.`
      );
      setEnrollmentNo('');
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
    } finally {
      setAdding(false);
    }
  };

  const handleSaveResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !onResetStudentPassword) return;
    if (resetPasswordValue.length < 6) {
      setResetStatus('Password must be at least 6 characters.');
      return;
    }
    const salt = generateSalt();
    const hash = await hashPassword(resetPasswordValue, salt);
    onResetStudentPassword(resetTarget.id, salt, hash);
    setResetTarget(null);
    setResetPasswordValue('');
    setResetStatus('');
    setAddSuccess(`Updated password for ${resetTarget.full_name} (${resetTarget.enrollment_no}).`);
  };

  const parsed = useMemo(() => parseCsvRows(csvText), [csvText]);
  const headers = parsed[0] ?? [];
  const dataRows = parsed.slice(1);
  const mapping = useMemo(() => autoMapStudentColumns(headers), [headers]);
  const preview = useMemo(
    () =>
      dataRows.length > 0
        ? mapRowsToStudents(
            dataRows,
            mapping,
            collegeId,
            new Set(students.map((s) => s.enrollment_no))
          )
        : { valid: [], skipped: 0, duplicates: 0 },
    [dataRows, mapping, collegeId, students]
  );

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setImportMessage('');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (preview.valid.length === 0) return;
    onImportStudents(preview.valid);
    setImportMessage(`Imported ${preview.valid.length} new student records into the pre-loaded directory.`);
    setCsvText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Add Students & Bulk Onboarding</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Add individual student accounts with login passwords, or bulk-import a CSV roster for first-time ID activation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCsvText(SAMPLE_BULK_CSV);
            setImportMessage('');
          }}
          className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          Load Sample CSV
        </button>
      </div>

      {/* Add Single Student Card */}
      <form
        onSubmit={handleAddSingleStudent}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Add New Student Account</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Password is hashed with salted SHA-256 before saving. Students can sign in immediately after creation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {colleges.length > 0 && (
            <div className="sm:col-span-2 lg:col-span-4">
              <label htmlFor="add-stu-college" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Assign to College *
              </label>
              <select
                id="add-stu-college"
                value={selectedCollegeId}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.college_code}){c.is_approved ? '' : ' · Pending approval'}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="add-stu-id" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Student / Enrollment ID *
            </label>
            <input
              id="add-stu-id"
              type="text"
              value={enrollmentNo}
              onChange={(e) => setEnrollmentNo(e.target.value)}
              placeholder="e.g. EN2027CS901"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-stu-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Full Name *
            </label>
            <input
              id="add-stu-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Riya Sharma"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-stu-dept" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Department
            </label>
            <select
              id="add-stu-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            >
              <option value="Computer Science">Computer Science</option>
              <option value="Electronics">Electronics</option>
              <option value="Data Science">Data Science</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Civil">Civil</option>
              <option value="Design">Design</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="add-stu-sem" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Semester
              </label>
              <input
                id="add-stu-sem"
                type="number"
                min={1}
                max={12}
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="add-stu-batch" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Batch Year
              </label>
              <input
                id="add-stu-batch"
                type="number"
                min={2020}
                max={2035}
                value={batchYear}
                onChange={(e) => setBatchYear(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label htmlFor="add-stu-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email Address *
            </label>
            <input
              id="add-stu-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="riya.sharma@westbridge.edu"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-stu-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Phone Number
            </label>
            <input
              id="add-stu-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1-555-0199"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="add-stu-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Login Password * (min. 6 characters)
              </label>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:underline"
              >
                Auto-generate
              </button>
            </div>
            <div className="flex gap-2">
              <input
                id="add-stu-password"
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set student login password"
                className="flex-1 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-mono text-sm"
              />
              <button
                type="submit"
                disabled={adding}
                className="h-10 px-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-medium whitespace-nowrap disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{adding ? 'Adding…' : 'Add Student'}</span>
              </button>
            </div>
          </div>
        </div>

        {addErrors.length > 0 && (
          <div role="alert" className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 space-y-0.5">
            {addErrors.map((err) => (
              <p key={err}>{err}</p>
            ))}
          </div>
        )}

        {addSuccess && (
          <p role="status" className="rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 px-3.5 py-2.5 text-xs font-medium text-teal-800 dark:text-teal-200">
            {addSuccess}
          </p>
        )}
      </form>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 transition-colors ${
          isDragging
            ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Drop a CSV file or paste spreadsheet rows below
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auto-maps Enrollment No, Name, Department, Semester, Email, Phone, and Batch Year.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0">
            <span>Choose CSV File</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>
        </div>

        <label htmlFor="bulk-csv-text" className="sr-only">
          CSV data
        </label>
        <textarea
          id="bulk-csv-text"
          rows={5}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="Enrollment No,Full Name,Department,Semester,Email,Phone,Batch Year"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 font-mono text-xs text-slate-800 dark:text-slate-200"
        />

        {importMessage && (
          <p role="status" className="mt-3 text-xs font-medium text-teal-700 dark:text-teal-300">
            {importMessage}
          </p>
        )}

        {dataRows.length > 0 && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                Preview: <strong>{preview.valid.length}</strong> valid · {preview.duplicates} duplicates · {preview.skipped} skipped
              </p>
              <button
                type="button"
                disabled={preview.valid.length === 0}
                onClick={handleConfirmImport}
                className="h-9 px-4 rounded-lg bg-indigo-700 text-white text-xs font-medium hover:bg-indigo-800 disabled:opacity-50"
              >
                Import {preview.valid.length} Students
              </button>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2 font-medium">Enrollment ID</th>
                    <th className="px-3 py-2 font-medium">Full Name</th>
                    <th className="px-3 py-2 font-medium">Department</th>
                    <th className="px-3 py-2 font-medium">Sem</th>
                    <th className="px-3 py-2 font-medium">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {preview.valid.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3 py-2 font-mono tabular-nums text-indigo-700 dark:text-indigo-300">{row.enrollment_no}</td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{row.full_name}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.department}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.current_semester}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Existing Directory */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pre-loaded Student Directory ({students.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Enrollment ID</th>
                <th className="px-4 py-3 font-medium">Student Name</th>
                <th className="px-4 py-3 font-medium">College</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium text-right">Sem</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium text-right">Logins</th>
                <th className="px-4 py-3 font-medium">Last Login</th>
                <th className="px-4 py-3 font-medium">Login Password</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.map((s) => {
                const col = colleges.find((c) => c.id === s.college_id);
                return (
                <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono tabular-nums text-indigo-700 dark:text-indigo-300 whitespace-nowrap">{s.enrollment_no}</td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {s.full_name}
                    {s.added_by_role === 'faculty' && (
                      <span className="block text-[10px] font-normal text-teal-700 dark:text-teal-300">
                        Added by Faculty{s.added_by_name ? `: ${s.added_by_name}` : ''}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">{col ? col.college_code : s.college_id}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">{s.department}</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-right">{s.current_semester}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">{s.email}</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {s.login_count ?? 0}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {s.last_login_at ? formatDateTimeDMY(s.last_login_at) : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={s.password_hash ? 'text-teal-700 dark:text-teal-300 font-medium' : 'text-amber-700 dark:text-amber-300 font-medium'}>
                      {s.password_hash ? 'Active' : 'Needs activation'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {onResetStudentPassword && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(s);
                          setResetPasswordValue('');
                          setResetStatus('');
                        }}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>{s.password_hash ? 'Reset PW' : 'Set PW'}</span>
                      </button>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-pw-title"
        >
          <form
            onSubmit={handleSaveResetPassword}
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <div>
              <h3 id="reset-pw-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Set Password for {resetTarget.full_name}
              </h3>
              <p className="mt-1 text-xs font-mono text-indigo-700 dark:text-indigo-300">
                {resetTarget.enrollment_no}
              </p>
            </div>
            <div>
              <label htmlFor="reset-pw-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                New Password (min. 6 characters)
              </label>
              <PasswordInput
                id="reset-pw-input"
                value={resetPasswordValue}
                onChange={setResetPasswordValue}
                placeholder="Enter new password"
                autoComplete="new-password"
                size="md"
                accent="indigo"
                showStrength
              />
            </div>
            {resetStatus && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{resetStatus}</p>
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
                className="h-9 px-4 rounded-lg bg-indigo-700 text-white text-xs font-medium hover:bg-indigo-800"
              >
                Save Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* 3. Dynamic Event & Custom Form Builder */
export const EventBuilderView: React.FC<{
  events: CampusEvent[];
  collegeId: string;
  onCreateEvent: (event: CampusEvent) => void;
}> = ({ events, collegeId, onCreateEvent }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('Workshop');
  const [departmentTag, setDepartmentTag] = useState('All Departments');
  const [venue, setVenue] = useState('');
  const [dateTime, setDateTime] = useState('2027-02-14T10:00');
  const [maxParticipants, setMaxParticipants] = useState(80);
  const [allowTeam, setAllowTeam] = useState(false);
  const [maxTeamSize, setMaxTeamSize] = useState(3);
  const [fields, setFields] = useState<CustomFormField[]>([
    { id: 'f-1', label: 'Session Preference', type: 'dropdown', required: true, options: ['Morning', 'Afternoon'] },
  ]);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [feedback, setFeedback] = useState('');

  const addField = () => {
    if (!newFieldLabel.trim()) return;
    const opts =
      newFieldType === 'dropdown'
        ? newFieldOptions
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;
    setFields((prev) => [
      ...prev,
      {
        id: `fld-${Date.now()}`,
        label: newFieldLabel.trim(),
        type: newFieldType,
        required: true,
        options: opts && opts.length > 0 ? opts : newFieldType === 'dropdown' ? ['Option A', 'Option B'] : undefined,
      },
    ]);
    setNewFieldLabel('');
    setNewFieldOptions('');
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !venue.trim()) {
      setFeedback('Please provide both an event title and venue.');
      return;
    }
    const bannerByCat: Record<EventCategory, string> = {
      Technical: EVENT_IMAGES.hackathon,
      Cultural: EVENT_IMAGES.cultural,
      Workshop: EVENT_IMAGES.robotics,
      Sports: EVENT_IMAGES.sports,
    };
    const newEvent: CampusEvent = {
      id: `evt-${Date.now()}`,
      organizer_id: 'admin-col-1',
      college_id: collegeId,
      title: title.trim(),
      description: description.trim() || 'Campus-wide student session hosted via CampusCore.',
      category,
      department_tag: departmentTag.trim() || 'All Departments',
      date_time: new Date(dateTime).toISOString(),
      venue: venue.trim(),
      registration_deadline: new Date(new Date(dateTime).getTime() - 86400000).toISOString(),
      max_participants: Math.max(10, Number(maxParticipants) || 50),
      allow_team: allowTeam,
      max_team_size: allowTeam ? Math.max(2, Number(maxTeamSize) || 2) : 1,
      custom_form_fields: fields,
      banner_image_url: bannerByCat[category],
      scope: 'college',
      created_at: new Date().toISOString(),
    };
    onCreateEvent(newEvent);
    setTitle('');
    setDescription('');
    setVenue('');
    setFeedback(`Published "${newEvent.title}" to the Student Event Discovery feed.`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
      <form
        onSubmit={handlePublish}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
      >
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Create Event & Custom Form</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Student profile details are attached automatically — only add event-specific registration fields below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="ev-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Event Title *
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cloud Native Architecture Bootcamp"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ev-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline key speakers, schedule, and what students should bring…"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="ev-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Category
            </label>
            <select
              id="ev-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="Technical">Technical</option>
              <option value="Cultural">Cultural</option>
              <option value="Sports">Sports</option>
              <option value="Workshop">Workshop</option>
            </select>
          </div>
          <div>
            <label htmlFor="ev-dept" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Department Tag
            </label>
            <input
              id="ev-dept"
              type="text"
              value={departmentTag}
              onChange={(e) => setDepartmentTag(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="ev-venue" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Venue *
            </label>
            <input
              id="ev-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Auditorium Hall A"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="ev-dt" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Date & Time
            </label>
            <input
              id="ev-dt"
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="ev-max" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Max Participants
            </label>
            <input
              id="ev-max"
              type="number"
              min={10}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-4 pt-5">
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={allowTeam}
                onChange={(e) => setAllowTeam(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-700"
              />
              <span>Team registration</span>
            </label>
            {allowTeam && (
              <input
                type="number"
                min={2}
                max={10}
                aria-label="Maximum team size"
                value={maxTeamSize}
                onChange={(e) => setMaxTeamSize(Number(e.target.value))}
                className="w-16 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-sm tabular-nums"
              />
            )}
          </div>
        </div>

        {/* Custom Fields Builder */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Custom Registration Fields</h3>

          <div className="space-y-2">
            {fields.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              >
                <span className="text-slate-800 dark:text-slate-200">
                  <strong>{f.label}</strong> · {f.type}
                  {f.options ? ` (${f.options.join(', ')})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setFields((prev) => prev.filter((item) => item.id !== f.id))}
                  aria-label={`Remove field ${f.label}`}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_auto] gap-2">
            <input
              type="text"
              value={newFieldLabel}
              onChange={(e) => setNewFieldLabel(e.target.value)}
              placeholder="Field label (e.g. T-shirt Size)"
              aria-label="New custom field label"
              className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              value={newFieldType}
              onChange={(e) => setNewFieldType(e.target.value as CustomFieldType)}
              aria-label="New custom field type"
              className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="text">Text</option>
              <option value="dropdown">Dropdown</option>
              <option value="checkbox">Checkbox</option>
            </select>
            <button
              type="button"
              onClick={addField}
              className="h-9 px-3 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Field
            </button>
          </div>
          {newFieldType === 'dropdown' && (
            <input
              type="text"
              value={newFieldOptions}
              onChange={(e) => setNewFieldOptions(e.target.value)}
              placeholder="Comma-separated options (e.g. S, M, L, XL)"
              aria-label="Dropdown options"
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
            />
          )}
        </div>

        {feedback && (
          <p role="status" className="text-xs font-medium text-teal-700 dark:text-teal-300">
            {feedback}
          </p>
        )}

        <button
          type="submit"
          className="h-10 px-5 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800"
        >
          Publish Event
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Published Events ({events.length})
        </h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {events.map((ev) => (
            <div key={ev.id} className="py-3 first:pt-0 last:pb-0 space-y-0.5">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{ev.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ev.category} · {ev.venue} · {ev.custom_form_fields.length} custom field{ev.custom_form_fields.length === 1 ? '' : 's'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 4. Notice Publisher */
export const NoticePublisherView: React.FC<{
  notices: Notice[];
  senderRole: 'college' | 'university';
  collegeId: string | null;
  authorName: string;
  onPublishNotice: (notice: Notice) => void;
}> = ({ notices, senderRole, collegeId, authorName, onPublishNotice }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scope, setScope] = useState<'college' | 'department'>(senderRole === 'university' ? 'college' : 'college');
  const [department, setDepartment] = useState('Computer Science');
  const [priority, setPriority] = useState<NoticePriority>('normal');
  const [status, setStatus] = useState('');

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setStatus('Please enter both a notice title and body message.');
      return;
    }
    const notice: Notice = {
      id: `not-${Date.now()}`,
      sender_role: senderRole === 'university' ? 'university' : scope,
      university_id: 'uni-1',
      college_id: senderRole === 'university' ? null : collegeId,
      department: senderRole === 'college' && scope === 'department' ? department : null,
      title: title.trim(),
      content: content.trim(),
      priority,
      author_name: authorName,
      created_at: new Date().toISOString(),
      read_by: [],
    };
    onPublishNotice(notice);
    setTitle('');
    setContent('');
    setStatus(`Notice "${notice.title}" broadcast live to targeted feeds.`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
      <form
        onSubmit={handlePublish}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {senderRole === 'university' ? 'Publish University Circular' : 'Publish College / Department Notice'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {senderRole === 'college' && (
            <div>
              <label htmlFor="pub-scope" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Audience
              </label>
              <select
                id="pub-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as 'college' | 'department')}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              >
                <option value="college">All College Students</option>
                <option value="department">Specific Department</option>
              </select>
            </div>
          )}
          {senderRole === 'college' && scope === 'department' && (
            <div>
              <label htmlFor="pub-dept" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Department
              </label>
              <select
                id="pub-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              >
                <option value="Computer Science">Computer Science</option>
                <option value="Electronics">Electronics</option>
                <option value="Data Science">Data Science</option>
                <option value="Mechanical">Mechanical</option>
                <option value="Civil">Civil</option>
              </select>
            </div>
          )}
          <div>
            <label htmlFor="pub-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Priority
            </label>
            <select
              id="pub-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as NoticePriority)}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            >
              <option value="normal">Normal</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="pub-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Headline *
          </label>
          <input
            id="pub-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Updated Lab Submission Window"
            className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="pub-content" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Notice Body *
          </label>
          <textarea
            id="pub-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the complete announcement for students and staff…"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm"
          />
        </div>
        {status && (
          <p role="status" className="text-xs font-medium text-teal-700 dark:text-teal-300">
            {status}
          </p>
        )}
        <button
          type="submit"
          className="h-10 px-5 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800"
        >
          Publish Notice
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Recent Published ({notices.length})
        </h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[460px] overflow-y-auto">
          {notices.map((n) => (
            <div key={n.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <span className={n.priority === 'urgent' ? 'text-rose-700 dark:text-rose-400 font-semibold' : ''}>
                  {n.priority === 'urgent' ? 'Urgent' : 'Normal'}
                </span>{' '}
                · {n.sender_role} · {n.read_by.length} reads
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{n.title}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 5. Live Attendance Roster & QR Check-in */
export const AttendanceTrackerView: React.FC<{
  events: CampusEvent[];
  registrations: EventRegistration[];
  onToggleCheckIn: (regId: string) => void;
  onScanTicketCode: (code: string) => { ok: boolean; message: string };
}> = ({ events, registrations, onToggleCheckIn, onScanTicketCode }) => {
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [scanCode, setScanCode] = useState('');
  const [scanResult, setScanResult] = useState<{ ok: boolean; message: string } | null>(null);

  const visibleRegs =
    selectedEventId === 'all'
      ? registrations
      : registrations.filter((r) => r.event_id === selectedEventId);

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanCode.trim()) return;
    const result = onScanTicketCode(scanCode.trim());
    setScanResult(result);
    if (result.ok) setScanCode('');
  };

  const handleExportCsv = () => {
    const label =
      selectedEventId === 'all'
        ? 'All Campus Events'
        : events.find((e) => e.id === selectedEventId)?.title ?? 'Event';
    const csv = buildRegistrationsCsv(label, visibleRegs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${selectedEventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Live RSVP & Attendance Tracker</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Scan QR ticket codes, toggle manual check-in, issue participation certificates, and export CSV rosters.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Scanner Bar + Filter */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
        <form
          onSubmit={handleScan}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 shrink-0">
            <QrCode className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <span>Ticket Check-in</span>
          </div>
          <label htmlFor="scan-ticket-input" className="sr-only">
            Enter or scan QR ticket code
          </label>
          <input
            id="scan-ticket-input"
            type="text"
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value)}
            placeholder="Scan or paste code (e.g. CCP-THON-S008-63)"
            className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-xs"
          />
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-indigo-700 text-white text-xs font-medium hover:bg-indigo-800 whitespace-nowrap"
          >
            Check In
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-2">
          <label htmlFor="att-event-filter" className="text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
            Event
          </label>
          <select
            id="att-event-filter"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            <option value="all">All events ({registrations.length})</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {scanResult && (
        <p
          role="status"
          className={`text-xs font-medium ${
            scanResult.ok ? 'text-teal-700 dark:text-teal-300' : 'text-rose-700 dark:text-rose-300'
          }`}
        >
          {scanResult.message}
        </p>
      )}

      {/* Roster Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Ticket Code</th>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Event</th>
                <th className="px-4 py-3 font-medium">Dept</th>
                <th className="px-4 py-3 font-medium">Team</th>
                <th className="px-4 py-3 font-medium text-right">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleRegs.map((reg) => {
                const ev = events.find((e) => e.id === reg.event_id);
                return (
                  <tr key={reg.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono tabular-nums text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                      {reg.ticket_qr_code}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{reg.student_name}</p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">{reg.enrollment_no}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">{ev?.title ?? reg.event_id}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">{reg.department}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {reg.team_name ? `${reg.team_name} (${reg.team_size})` : 'Individual'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleCheckIn(reg.id)}
                        className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                          reg.checked_in
                            ? 'bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {reg.checked_in ? 'Checked In' : 'Mark Present'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
