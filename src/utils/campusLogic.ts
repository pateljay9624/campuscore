import type {
  AdminAccount,
  CampusEvent,
  CollegeInfoCategory,
  CollegeInfoEntry,
  EventRegistration,
  FacultyCoordinatorRole,
  FacultyMember,
  Notice,
  PreloadedFaculty,
  PreloadedStudent,
  StudentPageConfig,
  UserRole,
} from '../types/campus';

export interface StudentColumnMapping {
  enrollment_no: number;
  full_name: number;
  department: number;
  current_semester: number;
  email: number;
  phone: number;
  batch_year: number;
}

/**
 * Parses RFC 4180-compatible CSV text (handling quoted fields and CRLF/LF newlines).
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);

  return rows;
}

/**
 * Automatically maps spreadsheet header labels to student record columns.
 */
export function autoMapStudentColumns(headers: string[]): StudentColumnMapping {
  const findIdx = (patterns: RegExp[], fallback: number): number => {
    const idx = headers.findIndex((h) => patterns.some((re) => re.test(h.toLowerCase())));
    return idx >= 0 ? idx : fallback;
  };

  return {
    enrollment_no: findIdx([/enroll/, /student.?id/, /roll/, /reg.?no/], 0),
    full_name: findIdx([/full.?name/, /^name$/, /student.?name/], 1),
    department: findIdx([/dept/, /department/, /branch/, /program/], 2),
    current_semester: findIdx([/sem/, /semester/], 3),
    email: findIdx([/email/, /e-mail/, /mail/], 4),
    phone: findIdx([/phone/, /mobile/, /contact/, /tel/], 5),
    batch_year: findIdx([/batch/, /year/, /cohort/], 6),
  };
}

export function mapRowsToStudents(
  rows: string[][],
  mapping: StudentColumnMapping,
  collegeId: string,
  existingEnrollments: Set<string> = new Set()
): { valid: PreloadedStudent[]; skipped: number; duplicates: number } {
  const valid: PreloadedStudent[] = [];
  let skipped = 0;
  let duplicates = 0;
  const seen = new Set(Array.from(existingEnrollments).map((e) => e.toUpperCase()));

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const enrollmentNo = (r[mapping.enrollment_no] ?? '').trim().toUpperCase();
    const fullName = (r[mapping.full_name] ?? '').trim();
    const department = (r[mapping.department] ?? '').trim() || 'General';
    const rawSem = Number.parseInt(r[mapping.current_semester] ?? '1', 10);
    const currentSemester = Number.isFinite(rawSem) && rawSem >= 1 && rawSem <= 12 ? rawSem : 1;
    const email = (r[mapping.email] ?? '').trim();
    const phone = (r[mapping.phone] ?? '').trim();
    const rawBatch = Number.parseInt(r[mapping.batch_year] ?? '2026', 10);
    const batchYear = Number.isFinite(rawBatch) && rawBatch >= 2000 && rawBatch <= 2040 ? rawBatch : 2026;

    if (!enrollmentNo || !fullName || !email || !email.includes('@')) {
      skipped++;
      continue;
    }

    if (seen.has(enrollmentNo)) {
      duplicates++;
      continue;
    }

    seen.add(enrollmentNo);
    valid.push({
      id: `stu-${enrollmentNo.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${i}`,
      college_id: collegeId,
      enrollment_no: enrollmentNo,
      full_name: fullName,
      email,
      phone: phone || 'Not provided',
      department,
      current_semester: currentSemester,
      batch_year: batchYear,
      is_registered: false,
    });
  }

  return { valid, skipped, duplicates };
}

export function lookupPreloadedStudent(
  students: PreloadedStudent[],
  enrollmentNo: string
): PreloadedStudent | null {
  const normalized = enrollmentNo.trim().toUpperCase();
  if (!normalized) return null;
  return students.find((s) => s.enrollment_no.toUpperCase() === normalized) ?? null;
}

export type NoticeFilterTab = 'all' | 'university' | 'college' | 'department';

export function filterNotices(
  notices: Notice[],
  tab: NoticeFilterTab,
  searchQuery: string,
  studentDepartment?: string
): Notice[] {
  const q = searchQuery.trim().toLowerCase();
  return notices
    .filter((n) => {
      if (tab === 'university' && n.sender_role !== 'university') return false;
      if (tab === 'college' && n.sender_role !== 'college') return false;
      if (tab === 'department') {
        if (n.sender_role !== 'department') return false;
        if (studentDepartment && n.department && n.department !== studentDepartment) return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.department ?? '').toLowerCase().includes(q) ||
        n.author_name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function validateEventRegistration(
  event: CampusEvent,
  responses: Record<string, string | boolean>,
  teamName: string,
  teamSize: number,
  currentCount: number
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];

  if (currentCount >= event.max_participants) {
    errors.push('This event has reached full participant capacity.');
  }

  if (event.allow_team) {
    if (teamSize > event.max_team_size || teamSize < 1) {
      errors.push(`Team size must be between 1 and ${event.max_team_size}.`);
    }
    if (teamSize > 1 && teamName.trim().length < 2) {
      errors.push('Please enter a team name for multi-member registration.');
    }
  }

  for (const field of event.custom_form_fields) {
    if (!field.required) continue;
    const val = responses[field.id];
    if (field.type === 'checkbox') {
      if (val !== true) errors.push(`Please confirm "${field.label}".`);
    } else if (typeof val !== 'string' || val.trim().length === 0) {
      errors.push(`"${field.label}" is required.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export interface AnalyticsSummary {
  totalStudents: number;
  registeredAccounts: number;
  activeEvents: number;
  noticesSent: number;
  totalRegistrations: number;
  checkedInCount: number;
  attendanceRate: number;
  departmentParticipation: Array<{ department: string; students: number; registrations: number; sharePct: number }>;
}

export function computeAnalytics(
  students: PreloadedStudent[],
  events: CampusEvent[],
  registrations: EventRegistration[],
  notices: Notice[]
): AnalyticsSummary {
  const totalStudents = students.length;
  const registeredAccounts = students.filter((s) => s.is_registered).length;
  const totalRegistrations = registrations.length;
  const checkedInCount = registrations.filter((r) => r.checked_in).length;
  const attendanceRate = totalRegistrations === 0 ? 0 : Math.round((checkedInCount / totalRegistrations) * 100);

  const deptStudents = new Map<string, number>();
  const deptRegs = new Map<string, number>();

  for (const s of students) {
    deptStudents.set(s.department, (deptStudents.get(s.department) ?? 0) + 1);
  }
  for (const r of registrations) {
    deptRegs.set(r.department, (deptRegs.get(r.department) ?? 0) + 1);
  }

  const allDepts = Array.from(new Set([...deptStudents.keys(), ...deptRegs.keys()]));
  const maxRegs = Math.max(1, ...allDepts.map((d) => deptRegs.get(d) ?? 0));

  const departmentParticipation = allDepts
    .map((department) => {
      const regCount = deptRegs.get(department) ?? 0;
      return {
        department,
        students: deptStudents.get(department) ?? 0,
        registrations: regCount,
        sharePct: Math.round((regCount / maxRegs) * 100),
      };
    })
    .sort((a, b) => b.registrations - a.registrations || b.students - a.students);

  return {
    totalStudents,
    registeredAccounts,
    activeEvents: events.length,
    noticesSent: notices.length,
    totalRegistrations,
    checkedInCount,
    attendanceRate,
    departmentParticipation,
  };
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRegistrationsCsv(
  eventTitle: string,
  registrations: EventRegistration[]
): string {
  const headers = [
    'Ticket Code',
    'Event',
    'Enrollment No',
    'Student Name',
    'Department',
    'Team Name',
    'Team Size',
    'Registered At',
    'Checked In',
    'Certificate Issued',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of registrations) {
    lines.push(
      [
        r.ticket_qr_code,
        eventTitle,
        r.enrollment_no,
        r.student_name,
        r.department,
        r.team_name ?? 'Individual',
        r.team_size,
        r.registration_date,
        r.checked_in ? 'Yes' : 'No',
        r.certificate_issued ? 'Yes' : 'No',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

export function generateTicketCode(eventId: string, enrollmentNo: string): string {
  const evPart = eventId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase().padEnd(4, 'X');
  const enPart = enrollmentNo.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
  const checksum = ((evPart.charCodeAt(0) + enPart.charCodeAt(0) + eventId.length * 13) % 90) + 10;
  return `CCP-${evPart}-${enPart}-${checksum}`;
}

export function generateSalt(byteLength = 12): string {
  const bytes = new Uint8Array(byteLength);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyStudentCredentials(
  students: PreloadedStudent[],
  enrollmentNo: string,
  password: string
): Promise<
  | { ok: true; student: PreloadedStudent }
  | { ok: false; reason: 'empty_fields' | 'not_found' | 'no_password' | 'wrong_password' }
> {
  if (!enrollmentNo.trim() || !password) {
    return { ok: false, reason: 'empty_fields' };
  }
  const student = lookupPreloadedStudent(students, enrollmentNo);
  if (!student) {
    return { ok: false, reason: 'not_found' };
  }
  if (!student.password_hash || !student.password_salt) {
    return { ok: false, reason: 'no_password' };
  }
  const computed = await hashPassword(password, student.password_salt);
  if (!timingSafeEqualHex(computed, student.password_hash)) {
    return { ok: false, reason: 'wrong_password' };
  }
  return { ok: true, student };
}

export interface NewStudentDraft {
  enrollment_no: string;
  full_name: string;
  department: string;
  current_semester: number;
  batch_year: number;
  email: string;
  phone: string;
  password: string;
}

export function validateNewStudentInput(
  draft: NewStudentDraft,
  existingStudents: PreloadedStudent[]
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const enrollment = draft.enrollment_no.trim().toUpperCase();

  if (enrollment.length < 4) {
    errors.push('Student / Enrollment ID must be at least 4 characters.');
  } else if (existingStudents.some((s) => s.enrollment_no.toUpperCase() === enrollment)) {
    errors.push(`Enrollment ID "${enrollment}" already exists.`);
  }

  if (draft.full_name.trim().length < 2) {
    errors.push('Full name is required.');
  }
  if (!draft.email.trim() || !draft.email.includes('@')) {
    errors.push('A valid student email address is required.');
  }
  if (!Number.isFinite(draft.current_semester) || draft.current_semester < 1 || draft.current_semester > 12) {
    errors.push('Semester must be between 1 and 12.');
  }
  if (draft.password.length < 6) {
    errors.push('Login password must be at least 6 characters.');
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Determines whether the active user is allowed to modify the Student Page configuration.
 * - Admin always has full edit access.
 * - Students are always read-only.
 * - Approved Faculty Coordinators can edit only when allowed by the Admin's editor_mode policy.
 */
export function canModifyStudentPage(
  role: UserRole,
  faculty: FacultyMember | null | undefined,
  config: StudentPageConfig
): boolean {
  if (role === 'admin') return true;
  if (role === 'student') return false;
  if (!faculty || !faculty.is_approved) return false;
  if (config.editor_mode === 'admin_only') return false;
  if (config.editor_mode === 'approved_faculty') return true;
  return faculty.permissions.canEditStudentPage;
}

export function formatStudentWelcome(
  template: string,
  studentFirstName: string,
  collegeName: string
): string {
  return template
    .replaceAll('{name}', studentFirstName)
    .replaceAll('{college}', collegeName);
}

export type OnboardingStage = 'university_admin' | 'faculty' | 'student_ready';

/**
 * Enforces the 3-stage onboarding order:
 * 1. 'university_admin' — no University Admin registered yet
 * 2. 'faculty' — University Admin registered, awaiting first Faculty Coordinator
 * 3. 'student_ready' — Admin + at least 1 Faculty registered; Student Portal unlocked
 */
export function getOnboardingStage(
  adminAccount: AdminAccount | null | undefined,
  facultyMembers: FacultyMember[]
): OnboardingStage {
  if (!adminAccount) return 'university_admin';
  if (facultyMembers.length === 0) return 'faculty';
  return 'student_ready';
}

export interface AdminSetupDraft {
  full_name: string;
  university_name?: string;
  university_code?: string;
  college_name: string;
  college_code: string;
  email: string;
  password: string;
  confirm_password: string;
}

export function validateAdminSetupInput(draft: AdminSetupDraft): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (draft.full_name.trim().length < 2) {
    errors.push('Admin full name is required.');
  }
  if (draft.university_name !== undefined && draft.university_name.trim().length < 3) {
    errors.push('University name is required.');
  }
  if (draft.university_code !== undefined && draft.university_code.trim().length < 2) {
    errors.push('University code is required (e.g. PSU-CA-01).');
  }
  if (draft.college_name.trim().length < 3) {
    errors.push('Primary college name is required.');
  }
  if (draft.college_code.trim().length < 2) {
    errors.push('College code is required (e.g. WIT-104).');
  }
  if (!draft.email.trim() || !draft.email.includes('@')) {
    errors.push('A valid admin email address is required.');
  }
  if (draft.password.length < 6) {
    errors.push('Admin password must be at least 6 characters.');
  }
  if (draft.password !== draft.confirm_password) {
    errors.push('Passwords do not match.');
  }
  return { ok: errors.length === 0, errors };
}

export async function verifyAdminCredentials(
  adminAccount: AdminAccount | null,
  email: string,
  password: string
): Promise<{ ok: true; admin: AdminAccount } | { ok: false; reason: 'not_configured' | 'empty_fields' | 'wrong_credentials' }> {
  if (!adminAccount) return { ok: false, reason: 'not_configured' };
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) return { ok: false, reason: 'empty_fields' };
  if (adminAccount.email.trim().toLowerCase() !== normalizedEmail) {
    return { ok: false, reason: 'wrong_credentials' };
  }
  const computed = await hashPassword(password, adminAccount.password_salt);
  if (!timingSafeEqualHex(computed, adminAccount.password_hash)) {
    return { ok: false, reason: 'wrong_credentials' };
  }
  return { ok: true, admin: adminAccount };
}

export interface FacultyRegistrationDraft {
  faculty_code: string;
  college_id: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  coordinator_role: string;
  password: string;
}

export function validateFacultyRegistrationInput(
  draft: FacultyRegistrationDraft,
  existingFaculty: FacultyMember[]
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const code = draft.faculty_code.trim().toUpperCase();
  const email = draft.email.trim().toLowerCase();

  if (code.length < 3) {
    errors.push('Faculty ID / Code must be at least 3 characters (e.g. FAC-2026-02).');
  } else if (existingFaculty.some((f) => f.faculty_code.toUpperCase() === code)) {
    errors.push(`Faculty ID "${code}" is already registered.`);
  }
  if (!draft.college_id) {
    errors.push('Please select a college.');
  }
  if (draft.full_name.trim().length < 2) {
    errors.push('Full name is required.');
  }
  if (!email || !email.includes('@')) {
    errors.push('A valid faculty email address is required.');
  } else if (existingFaculty.some((f) => f.email.toLowerCase() === email)) {
    errors.push(`Email "${email}" is already registered.`);
  }
  if (draft.password.length < 6) {
    errors.push('Password must be at least 6 characters.');
  }
  return { ok: errors.length === 0, errors };
}

export async function verifyFacultyCredentials(
  facultyMembers: FacultyMember[],
  collegeId: string,
  identifier: string,
  password: string
): Promise<
  | { ok: true; faculty: FacultyMember }
  | {
      ok: false;
      reason: 'empty_fields' | 'not_found' | 'wrong_college' | 'wrong_password' | 'not_approved';
      actualCollegeId?: string;
    }
> {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized || !password) {
    return { ok: false, reason: 'empty_fields' };
  }
  const faculty = facultyMembers.find(
    (f) => f.faculty_code.toLowerCase() === normalized || f.email.toLowerCase() === normalized
  );
  if (!faculty) {
    return { ok: false, reason: 'not_found' };
  }
  if (collegeId && faculty.college_id !== collegeId) {
    return { ok: false, reason: 'wrong_college', actualCollegeId: faculty.college_id };
  }
  const computed = await hashPassword(password, faculty.password_salt);
  if (!timingSafeEqualHex(computed, faculty.password_hash)) {
    return { ok: false, reason: 'wrong_password' };
  }
  if (!faculty.is_approved) {
    return { ok: false, reason: 'not_approved' };
  }
  return { ok: true, faculty };
}

/**
 * Formats an ISO timestamp strictly as DD/MM/YYYY (date/month/year).
 */
export function formatDateDMY(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Formats an ISO timestamp strictly as DD/MM/YYYY · HH:MM AM/PM.
 */
export function formatDateTimeDMY(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const dmy = formatDateDMY(iso);
  const rawHours = date.getHours();
  const suffix = rawHours >= 12 ? 'PM' : 'AM';
  const hh = String(rawHours % 12 || 12).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dmy} · ${hh}:${min} ${suffix}`;
}

/**
 * Strict RBAC: ONLY Admin can view the College Information directory (including entries added by faculty).
 */
export function canViewCollegeInfoDirectory(role: UserRole): boolean {
  return role === 'admin';
}

/**
 * Admin can always add college info; approved Faculty can submit privately to Admin unless restricted by Admin.
 * Students can never add college info.
 */
export function canSubmitCollegeInfo(
  role: UserRole,
  faculty?: FacultyMember | null
): boolean {
  if (role === 'admin') return true;
  if (role === 'student') return false;
  if (!faculty || !faculty.is_approved) return false;
  return faculty.permissions.canAddCollegeInfo !== false;
}

export interface CollegeInfoDraft {
  college_id: string;
  title: string;
  category: CollegeInfoCategory;
  details: string;
}

export function validateCollegeInfoInput(draft: CollegeInfoDraft): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!draft.college_id.trim()) {
    errors.push('Please select a registered college.');
  }
  if (draft.title.trim().length < 3) {
    errors.push('Information title must be at least 3 characters.');
  }
  if (draft.details.trim().length < 5) {
    errors.push('Please provide details (at least 5 characters).');
  }
  return { ok: errors.length === 0, errors };
}

export function filterCollegeInfoForAdmin(
  entries: CollegeInfoEntry[],
  filters: {
    collegeId: string;
    source: 'all' | 'faculty' | 'admin';
    category: 'All' | CollegeInfoCategory;
  }
): CollegeInfoEntry[] {
  return entries
    .filter((entry) => {
      if (filters.collegeId !== 'all' && entry.college_id !== filters.collegeId) return false;
      if (filters.source !== 'all' && entry.added_by_role !== filters.source) return false;
      if (filters.category !== 'All' && entry.category !== filters.category) return false;
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

/**
 * Looks up a University-added pre-loaded faculty record by faculty code OR email (case-insensitive).
 */
export function lookupPreloadedFaculty(
  roster: PreloadedFaculty[],
  identifier: string
): PreloadedFaculty | null {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return null;
  return (
    roster.find(
      (f) =>
        f.faculty_code.trim().toLowerCase() === normalized ||
        f.email.trim().toLowerCase() === normalized
    ) ?? null
  );
}

export interface PreloadedFacultyDraft {
  college_id: string;
  faculty_code: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  coordinator_role: FacultyCoordinatorRole;
}

export function validatePreloadedFacultyInput(
  draft: PreloadedFacultyDraft,
  existingPreloaded: PreloadedFaculty[],
  existingRegistered: FacultyMember[]
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const code = draft.faculty_code.trim().toUpperCase();
  const email = draft.email.trim().toLowerCase();

  if (!draft.college_id.trim()) {
    errors.push('Please select a college.');
  }
  if (code.length < 3) {
    errors.push('Faculty ID / Code must be at least 3 characters.');
  } else if (
    existingPreloaded.some((f) => f.faculty_code.toUpperCase() === code) ||
    existingRegistered.some((f) => f.faculty_code.toUpperCase() === code)
  ) {
    errors.push(`Faculty ID "${code}" already exists in the roster.`);
  }
  if (draft.full_name.trim().length < 2) {
    errors.push('Faculty full name is required.');
  }
  if (!email || !email.includes('@')) {
    errors.push('A valid faculty email address is required.');
  } else if (
    existingPreloaded.some((f) => f.email.toLowerCase() === email) ||
    existingRegistered.some((f) => f.email.toLowerCase() === email)
  ) {
    errors.push(`Faculty email "${email}" already exists in the roster.`);
  }
  if (draft.designation.trim().length < 2) {
    errors.push('Designation is required (e.g. Assistant Professor).');
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Determines whether the user can manage the student essential info roster and view student login tracking.
 */
export function canManageStudentRoster(
  role: UserRole,
  faculty?: FacultyMember | null
): boolean {
  if (role === 'admin') return true;
  if (role === 'student') return false;
  if (!faculty || !faculty.is_approved) return false;
  return faculty.permissions.canManageStudents !== false;
}

/**
 * Only Admin and approved Faculty Coordinators (with student management access) can set or reset student passwords.
 * Students can never set or change passwords themselves.
 */
export function canChangeStudentPassword(
  role: UserRole,
  faculty?: FacultyMember | null
): boolean {
  return canManageStudentRoster(role, faculty);
}

/**
 * Only Admin and approved Faculty Coordinators can change faculty passwords.
 * - Admin can reset any faculty member's password.
 * - Approved Faculty can change their own password, and can reset other faculty passwords
 *   when explicitly granted the `canManageFacultyPasswords` permission by Admin.
 * - Students can never change faculty passwords.
 */
export function canChangeFacultyPassword(
  role: UserRole,
  actorFaculty: FacultyMember | null | undefined,
  targetFacultyId: string
): boolean {
  if (role === 'admin') return true;
  if (role === 'student') return false;
  if (!actorFaculty || !actorFaculty.is_approved) return false;
  if (actorFaculty.id === targetFacultyId) return true;
  return actorFaculty.permissions.canManageFacultyPasswords === true;
}

export interface EssentialStudentDraft {
  college_id: string;
  enrollment_no: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  current_semester: number;
  batch_year: number;
  password?: string;
}

/**
 * Validates student essential info added by Faculty or Admin (password optional for Activate-ID auto-fill flow).
 */
export function validateEssentialStudentInput(
  draft: EssentialStudentDraft,
  existingStudents: PreloadedStudent[]
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const enrollment = draft.enrollment_no.trim().toUpperCase();

  if (!draft.college_id.trim()) {
    errors.push('Please select a college.');
  }
  if (enrollment.length < 4) {
    errors.push('Enrollment ID must be at least 4 characters.');
  } else if (existingStudents.some((s) => s.enrollment_no.toUpperCase() === enrollment)) {
    errors.push(`Enrollment ID "${enrollment}" already exists.`);
  }
  if (draft.full_name.trim().length < 2) {
    errors.push('Student full name is required.');
  }
  if (!draft.email.trim() || !draft.email.includes('@')) {
    errors.push('A valid student email address is required.');
  }
  if (!Number.isFinite(draft.current_semester) || draft.current_semester < 1 || draft.current_semester > 12) {
    errors.push('Semester must be between 1 and 12.');
  }
  if (draft.password && draft.password.length > 0 && draft.password.length < 6) {
    errors.push('If setting a password, it must be at least 6 characters.');
  }
  return { ok: errors.length === 0, errors };
}

export interface StudentLoginStats {
  total: number;
  loggedInCount: number;
  notLoggedInCount: number;
  totalLoginSessions: number;
}

export function computeStudentLoginStats(
  students: PreloadedStudent[],
  collegeId?: string
): StudentLoginStats {
  const scoped =
    collegeId && collegeId !== 'all'
      ? students.filter((s) => s.college_id === collegeId)
      : students;
  const loggedInStudents = scoped.filter((s) => (s.login_count ?? 0) > 0 || Boolean(s.last_login_at));
  const totalLoginSessions = scoped.reduce((sum, s) => sum + (s.login_count ?? (s.last_login_at ? 1 : 0)), 0);
  return {
    total: scoped.length,
    loggedInCount: loggedInStudents.length,
    notLoggedInCount: Math.max(0, scoped.length - loggedInStudents.length),
    totalLoginSessions,
  };
}

export function filterStudentLoginRecords(
  students: PreloadedStudent[],
  filters: {
    collegeId: string;
    status: 'all' | 'logged_in' | 'not_logged_in';
    search: string;
  }
): PreloadedStudent[] {
  const q = filters.search.trim().toLowerCase();
  return students
    .filter((s) => {
      if (filters.collegeId !== 'all' && s.college_id !== filters.collegeId) return false;
      const hasLoggedIn = (s.login_count ?? 0) > 0 || Boolean(s.last_login_at);
      if (filters.status === 'logged_in' && !hasLoggedIn) return false;
      if (filters.status === 'not_logged_in' && hasLoggedIn) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.enrollment_no.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.section ?? '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const aTime = a.last_login_at ? new Date(a.last_login_at).getTime() : 0;
      const bTime = b.last_login_at ? new Date(b.last_login_at).getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return a.full_name.localeCompare(b.full_name);
    });
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Empty' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    minLength: boolean;
    hasCaseMix: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

/**
 * Evaluates password strength strictly as a pure helper for registration UI feedback.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 6,
    hasCaseMix: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return { score: 0, label: 'Empty', checks };
  }

  let raw = 0;
  if (checks.minLength) raw += 1;
  if (checks.hasCaseMix) raw += 1;
  if (checks.hasNumber) raw += 1;
  if (checks.hasSymbol) raw += 1;

  // Penalize very short passwords even if they mix characters
  if (password.length < 6 && raw > 1) {
    raw = 1;
  }

  const score = Math.max(1, Math.min(4, raw)) as 1 | 2 | 3 | 4;
  const labelMap: Record<1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return { score, label: labelMap[score], checks };
}

/* ── Student Productivity Pure Helpers ─────────────────────────────────────── */

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(
    date.getUTCHours()
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}

/**
 * Generates an RFC 5545 .ics calendar invite for any campus event.
 */
export function buildEventIcsContent(
  event: Pick<CampusEvent, 'id' | 'title' | 'description' | 'venue' | 'date_time'>,
  durationHours = 2
): string {
  const start = new Date(event.date_time);
  const validStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + Math.max(0.5, durationHours) * 60 * 60 * 1000);
  const stamp = formatIcsUtc(new Date());

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusCore//Student Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@campuscore.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatIcsUtc(validStart)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(event.venue)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export interface NextEventInfo {
  event: CampusEvent;
  isRegistered: boolean;
  daysLeft: number;
  label: string;
}

/**
 * Returns the student's soonest upcoming registered event (or nearest open campus event) with countdown label.
 */
export function getNextUpcomingEvent(
  events: CampusEvent[],
  registrations: EventRegistration[],
  enrollmentNo: string,
  nowMs: number = Date.now()
): NextEventInfo | null {
  const regIds = new Set(
    registrations.filter((r) => r.enrollment_no === enrollmentNo).map((r) => r.event_id)
  );
  const upcoming = events
    .filter((e) => {
      const t = new Date(e.date_time).getTime();
      return !Number.isNaN(t) && t >= nowMs - 24 * 60 * 60 * 1000;
    })
    .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime());

  if (upcoming.length === 0) return null;

  const picked = upcoming.find((e) => regIds.has(e.id)) ?? upcoming[0];
  const diffMs = new Date(picked.date_time).getTime() - nowMs;
  const daysLeft = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  const label =
    diffMs <= 0
      ? 'Happening today'
      : daysLeft === 0
      ? 'Later today'
      : daysLeft === 1
      ? 'Tomorrow'
      : `In ${daysLeft} days`;

  return {
    event: picked,
    isRegistered: regIds.has(picked.id),
    daysLeft,
    label,
  };
}

export interface AttendanceStats {
  percentage: number;
  status: 'safe' | 'borderline' | 'short';
  canMiss: number;
  mustAttend: number;
  guidance: string;
}

/**
 * Computes attendance percentage and exact safe-to-miss / must-attend guidance against a target percentage.
 */
export function computeAttendanceStats(
  attended: number,
  total: number,
  targetPct = 75
): AttendanceStats {
  const safeAttended = Math.max(0, Math.floor(attended));
  const safeTotal = Math.max(safeAttended, Math.floor(total));
  const clampedTarget = Math.min(99, Math.max(50, targetPct)) / 100;

  if (safeTotal === 0) {
    return {
      percentage: 100,
      status: 'safe',
      canMiss: 0,
      mustAttend: 0,
      guidance: 'Tap + Attended or + Missed to start tracking.',
    };
  }

  const percentage = Math.round((safeAttended / safeTotal) * 1000) / 10;

  if (safeAttended / safeTotal >= clampedTarget) {
    const canMiss = Math.max(0, Math.floor(safeAttended / clampedTarget - safeTotal));
    return {
      percentage,
      status: canMiss === 0 ? 'borderline' : 'safe',
      canMiss,
      mustAttend: 0,
      guidance:
        canMiss === 0
          ? `On target (${targetPct}%). Attend the next class to stay safe.`
          : `You can safely miss ${canMiss} ${canMiss === 1 ? 'class' : 'classes'}.`,
    };
  }

  const mustAttend = Math.max(
    1,
    Math.ceil((clampedTarget * safeTotal - safeAttended) / (1 - clampedTarget))
  );
  return {
    percentage,
    status: 'short',
    canMiss: 0,
    mustAttend,
    guidance: `Attend next ${mustAttend} ${mustAttend === 1 ? 'class' : 'classes'} to reach ${targetPct}%.`,
  };
}

export interface GpaCourseItem {
  credits: number;
  gradePoint: number;
}

/**
 * Computes weighted SGPA (10-point scale) and total credits from a course list.
 */
export function computeSgpa(courses: GpaCourseItem[]): { sgpa: number; totalCredits: number; percentageEst: number } {
  let totalCredits = 0;
  let weightedPoints = 0;

  for (const c of courses) {
    const credits = Number.isFinite(c.credits) && c.credits > 0 ? c.credits : 0;
    const gp = Number.isFinite(c.gradePoint) ? Math.min(10, Math.max(0, c.gradePoint)) : 0;
    totalCredits += credits;
    weightedPoints += credits * gp;
  }

  if (totalCredits === 0) {
    return { sgpa: 0, totalCredits: 0, percentageEst: 0 };
  }

  const sgpa = Math.round((weightedPoints / totalCredits) * 100) / 100;
  const percentageEst = Math.round(Math.min(100, sgpa * 9.5) * 10) / 10;
  return { sgpa, totalCredits, percentageEst };
}



