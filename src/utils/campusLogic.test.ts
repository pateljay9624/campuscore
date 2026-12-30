import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoMapStudentColumns,
  buildEventIcsContent,
  buildRegistrationsCsv,
  canManageStudentRoster,
  canChangeStudentPassword,
  canChangeFacultyPassword,
  canModifyStudentPage,
  canSubmitCollegeInfo,
  canViewCollegeInfoDirectory,
  computeAnalytics,
  computeAttendanceStats,
  computeSgpa,
  computeStudentLoginStats,
  evaluatePasswordStrength,
  filterCollegeInfoForAdmin,
  filterNotices,
  filterStudentLoginRecords,
  formatDateDMY,
  formatDateTimeDMY,
  formatStudentWelcome,
  generateTicketCode,
  getNextUpcomingEvent,
  getOnboardingStage,
  hashPassword,
  lookupPreloadedFaculty,
  lookupPreloadedStudent,
  mapRowsToStudents,
  parseCsvRows,
  validateAdminSetupInput,
  validateCollegeInfoInput,
  validateEssentialStudentInput,
  validateEventRegistration,
  validateFacultyRegistrationInput,
  validateNewStudentInput,
  validatePreloadedFacultyInput,
  verifyAdminCredentials,
  verifyFacultyCredentials,
  verifyStudentCredentials,
} from './campusLogic';
import type {
  AdminAccount,
  CampusEvent,
  CollegeInfoEntry,
  EventRegistration,
  FacultyMember,
  Notice,
  PreloadedFaculty,
  PreloadedStudent,
  StudentPageConfig,
} from '../types/campus';

test('parseCsvRows handles quoted commas and CRLF lines', () => {
  const raw = 'Enrollment No,Full Name,Department,Semester,Email,Phone,Batch\r\n"24CS101","Rao, Ananya",Computer Science,4,ananya@campus.edu,"555-0101",2026\n';
  const rows = parseCsvRows(raw);
  assert.equal(rows.length, 2);
  assert.equal(rows[1][1], 'Rao, Ananya');
  assert.equal(rows[1][2], 'Computer Science');
});

test('autoMapStudentColumns and mapRowsToStudents validate and skip duplicates', () => {
  const headers = ['Student ID', 'Name', 'Branch', 'Sem', 'Email', 'Mobile', 'Year'];
  const mapping = autoMapStudentColumns(headers);
  const rows = [
    ['24CS101', 'Ananya Rao', 'Computer Science', '4', 'ananya@campus.edu', '555-0101', '2026'],
    ['24EC202', 'David Kim', 'Electronics', '6', 'david@campus.edu', '555-0102', '2025'],
    ['', 'Missing ID', 'Mechanical', '2', 'missing@campus.edu', '555-0103', '2027'],
    ['24CS101', 'Duplicate Entry', 'Computer Science', '4', 'dup@campus.edu', '555-0104', '2026'],
  ];
  const result = mapRowsToStudents(rows, mapping, 'col-1', new Set(['24EC202']));
  assert.equal(result.valid.length, 1);
  assert.equal(result.valid[0].enrollment_no, '24CS101');
  assert.equal(result.skipped, 1);
  assert.equal(result.duplicates, 2);
});

test('lookupPreloadedStudent matches case-insensitively', () => {
  const students: PreloadedStudent[] = [
    {
      id: '1',
      college_id: 'col-1',
      enrollment_no: 'EN2026CS042',
      full_name: 'Maya Chen',
      email: 'maya@campus.edu',
      phone: '555-0199',
      department: 'Computer Science',
      current_semester: 5,
      batch_year: 2026,
      is_registered: true,
    },
  ];
  assert.equal(lookupPreloadedStudent(students, 'en2026cs042')?.full_name, 'Maya Chen');
  assert.equal(lookupPreloadedStudent(students, 'UNKNOWN'), null);
});

test('filterNotices respects tabs and department scoping', () => {
  const notices: Notice[] = [
    {
      id: 'n1',
      sender_role: 'university',
      university_id: 'u1',
      college_id: null,
      department: null,
      title: 'Exam Schedule',
      content: 'Finals start Monday.',
      priority: 'urgent',
      author_name: 'Registrar',
      created_at: '2026-12-20T10:00:00Z',
      read_by: [],
    },
    {
      id: 'n2',
      sender_role: 'department',
      university_id: 'u1',
      college_id: 'c1',
      department: 'Computer Science',
      title: 'OS Lab Viva',
      content: 'Room 304.',
      priority: 'normal',
      author_name: 'CS Dept',
      created_at: '2026-12-22T10:00:00Z',
      read_by: [],
    },
    {
      id: 'n3',
      sender_role: 'department',
      university_id: 'u1',
      college_id: 'c1',
      department: 'Civil Engineering',
      title: 'Survey Camp',
      content: 'Field trip.',
      priority: 'normal',
      author_name: 'Civil Dept',
      created_at: '2026-12-21T10:00:00Z',
      read_by: [],
    },
  ];
  assert.equal(filterNotices(notices, 'all', '').length, 3);
  assert.equal(filterNotices(notices, 'university', '').length, 1);
  assert.equal(filterNotices(notices, 'department', '', 'Computer Science').length, 1);
  assert.equal(filterNotices(notices, 'all', 'viva').length, 1);
});

test('validateEventRegistration enforces capacity, team rules, and custom fields', () => {
  const event: CampusEvent = {
    id: 'evt-1',
    organizer_id: 'admin-1',
    college_id: 'col-1',
    title: 'Hackathon',
    description: 'Annual build sprint',
    category: 'Technical',
    department_tag: 'Computer Science',
    date_time: '2027-01-15T09:00:00Z',
    venue: 'Glass Atrium',
    registration_deadline: '2027-01-12T23:59:00Z',
    max_participants: 10,
    allow_team: true,
    max_team_size: 4,
    custom_form_fields: [
      { id: 'track', label: 'Track', type: 'dropdown', required: true, options: ['AI', 'Web'] },
      { id: 'coc', label: 'Code of Conduct', type: 'checkbox', required: true },
    ],
    banner_image_url: '/banner.jpg',
    scope: 'college',
    created_at: '2026-12-01T10:00:00Z',
  };
  const invalid = validateEventRegistration(event, { track: '', coc: false }, '', 2, 3);
  assert.equal(invalid.ok, false);
  assert.equal(invalid.errors.length, 3);

  const valid = validateEventRegistration(event, { track: 'AI', coc: true }, 'ByteBuilders', 3, 3);
  assert.equal(valid.ok, true);
  assert.equal(valid.errors.length, 0);
});

test('computeAnalytics calculates attendance rate and department totals', () => {
  const students: PreloadedStudent[] = [
    { id: '1', college_id: 'c1', enrollment_no: 'S1', full_name: 'A', email: 'a@x.edu', phone: '1', department: 'CS', current_semester: 4, batch_year: 2026, is_registered: true },
    { id: '2', college_id: 'c1', enrollment_no: 'S2', full_name: 'B', email: 'b@x.edu', phone: '2', department: 'ECE', current_semester: 4, batch_year: 2026, is_registered: false },
  ];
  const regs: EventRegistration[] = [
    { id: 'r1', event_id: 'e1', student_id: '1', enrollment_no: 'S1', student_name: 'A', department: 'CS', registration_date: '2026-12-20', team_size: 1, custom_responses: {}, ticket_qr_code: 'T1', checked_in: true, checked_in_at: '2026-12-21', certificate_issued: true },
    { id: 'r2', event_id: 'e1', student_id: '2', enrollment_no: 'S2', student_name: 'B', department: 'ECE', registration_date: '2026-12-20', team_size: 1, custom_responses: {}, ticket_qr_code: 'T2', checked_in: false, checked_in_at: null, certificate_issued: false },
  ];
  const stats = computeAnalytics(students, [], regs, []);
  assert.equal(stats.totalStudents, 2);
  assert.equal(stats.registeredAccounts, 1);
  assert.equal(stats.attendanceRate, 50);
  assert.equal(stats.departmentParticipation.length, 2);
});

test('buildRegistrationsCsv escapes commas and generateTicketCode is deterministic', () => {
  const regs: EventRegistration[] = [
    { id: 'r1', event_id: 'evt-99', student_id: '1', enrollment_no: 'EN2026CS042', student_name: 'Chen, Maya', department: 'CS', registration_date: '2026-12-20', team_name: 'Nova', team_size: 2, custom_responses: {}, ticket_qr_code: 'CCP-T99-042', checked_in: true, checked_in_at: '2026-12-21', certificate_issued: true },
  ];
  const csv = buildRegistrationsCsv('Hackathon, 2027', regs);
  assert.ok(csv.includes('"Hackathon, 2027"'));
  assert.ok(csv.includes('"Chen, Maya"'));
  assert.equal(generateTicketCode('evt-hackathon', 'EN2026CS042'), generateTicketCode('evt-hackathon', 'EN2026CS042'));
});

test('hashPassword and verifyStudentCredentials validate student logins accurately', async () => {
  const hash = await hashPassword('MySecret@99', 'salt-abc');
  const students: PreloadedStudent[] = [
    {
      id: 's1',
      college_id: 'col-1',
      enrollment_no: 'EN2027CS901',
      full_name: 'Riya Sharma',
      email: 'riya@westbridge.edu',
      phone: '555-0199',
      department: 'Computer Science',
      current_semester: 2,
      batch_year: 2027,
      is_registered: true,
      password_salt: 'salt-abc',
      password_hash: hash,
    },
    {
      id: 's2',
      college_id: 'col-1',
      enrollment_no: 'EN2027EC902',
      full_name: 'Pending Student',
      email: 'pending@westbridge.edu',
      phone: '555-0200',
      department: 'Electronics',
      current_semester: 1,
      batch_year: 2027,
      is_registered: false,
    },
  ];

  const ok = await verifyStudentCredentials(students, 'en2027cs901', 'MySecret@99');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.student.full_name, 'Riya Sharma');

  const wrongPw = await verifyStudentCredentials(students, 'EN2027CS901', 'wrong');
  assert.equal(wrongPw.ok, false);
  if (!wrongPw.ok) assert.equal(wrongPw.reason, 'wrong_password');

  const pending = await verifyStudentCredentials(students, 'EN2027EC902', 'anything');
  assert.equal(pending.ok, false);
  if (!pending.ok) assert.equal(pending.reason, 'no_password');

  const missing = await verifyStudentCredentials(students, 'UNKNOWN', 'anything');
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.reason, 'not_found');
});

test('validateNewStudentInput rejects duplicates and short passwords', () => {
  const existing: PreloadedStudent[] = [
    {
      id: '1',
      college_id: 'col-1',
      enrollment_no: 'EN2026CS042',
      full_name: 'Maya Chen',
      email: 'maya@westbridge.edu',
      phone: '555-0124',
      department: 'Computer Science',
      current_semester: 5,
      batch_year: 2026,
      is_registered: true,
    },
  ];

  const invalid = validateNewStudentInput(
    {
      enrollment_no: 'EN2026CS042',
      full_name: 'A',
      department: 'CS',
      current_semester: 15,
      batch_year: 2027,
      email: 'not-an-email',
      phone: '',
      password: '123',
    },
    existing
  );
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.length >= 4);

  const valid = validateNewStudentInput(
    {
      enrollment_no: 'EN2027CS901',
      full_name: 'Riya Sharma',
      department: 'Computer Science',
      current_semester: 2,
      batch_year: 2027,
      email: 'riya@westbridge.edu',
      phone: '555-0199',
      password: 'Password@1',
    },
    existing
  );
  assert.equal(valid.ok, true);
});

test('canModifyStudentPage enforces admin, student, and faculty editor_mode policies', () => {
  const baseConfig: StudentPageConfig = {
    welcome_heading: 'Hi {name}',
    welcome_subtitle: 'Sub',
    pinned_banner_enabled: false,
    pinned_banner_text: '',
    accent_theme: 'indigo',
    show_notice_board: true,
    show_events: true,
    show_tickets: true,
    show_id_card: true,
    show_utilities: true,
    show_shared_info: true,
    editor_mode: 'admin_only',
    last_updated_by: 'Admin',
    last_updated_role: 'admin',
    last_updated_at: '2026-12-23T00:00:00Z',
  };

  const approvedNoEdit: FacultyMember = {
    id: 'f1',
    faculty_code: 'FAC-1',
    college_id: 'col-1',
    full_name: 'Dr. A',
    email: 'a@campus.edu',
    phone: '123',
    department: 'CS',
    coordinator_role: 'Event Coordinator',
    is_approved: true,
    permissions: { canShareInfo: true, canCoordinateEvents: true, canCheckIn: true, canEditStudentPage: false },
    password_salt: 's',
    password_hash: 'h',
    created_at: '2026-12-01',
  };
  const approvedWithEdit: FacultyMember = {
    ...approvedNoEdit,
    id: 'f2',
    permissions: { ...approvedNoEdit.permissions, canEditStudentPage: true },
  };
  const unapprovedWithEdit: FacultyMember = { ...approvedWithEdit, id: 'f3', is_approved: false };

  // Admin always true; Student always false
  assert.equal(canModifyStudentPage('admin', null, baseConfig), true);
  assert.equal(canModifyStudentPage('student', null, { ...baseConfig, editor_mode: 'approved_faculty' }), false);

  // admin_only blocks all faculty
  assert.equal(canModifyStudentPage('faculty', approvedWithEdit, baseConfig), false);

  // selected_faculty allows only checked & approved faculty
  const selectedCfg = { ...baseConfig, editor_mode: 'selected_faculty' as const };
  assert.equal(canModifyStudentPage('faculty', approvedNoEdit, selectedCfg), false);
  assert.equal(canModifyStudentPage('faculty', approvedWithEdit, selectedCfg), true);
  assert.equal(canModifyStudentPage('faculty', unapprovedWithEdit, selectedCfg), false);

  // approved_faculty allows any approved faculty, blocks unapproved
  const allApprovedCfg = { ...baseConfig, editor_mode: 'approved_faculty' as const };
  assert.equal(canModifyStudentPage('faculty', approvedNoEdit, allApprovedCfg), true);
  assert.equal(canModifyStudentPage('faculty', unapprovedWithEdit, allApprovedCfg), false);

  assert.equal(formatStudentWelcome('Welcome, {name} at {college}', 'Maya', 'WIT'), 'Welcome, Maya at WIT');
});

test('validateAdminSetupInput and verifyAdminCredentials work properly', async () => {
  const bad = validateAdminSetupInput({
    full_name: 'A',
    college_name: 'X',
    college_code: '',
    email: 'bad',
    password: '123',
    confirm_password: '456',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 5);

  const okDraft = validateAdminSetupInput({
    full_name: 'Dr. Kavita Sharma',
    college_name: 'Westbridge Institute',
    college_code: 'WIT-104',
    email: 'admin@westbridge.edu',
    password: 'Password@2027',
    confirm_password: 'Password@2027',
  });
  assert.equal(okDraft.ok, true);

  const hash = await hashPassword('Password@2027', 'adm-salt');
  const admin: AdminAccount = {
    id: 'adm-1',
    full_name: 'Dr. Kavita Sharma',
    email: 'admin@westbridge.edu',
    college_name: 'Westbridge Institute',
    college_code: 'WIT-104',
    password_salt: 'adm-salt',
    password_hash: hash,
    registered_at: '2026-12-23T00:00:00Z',
  };

  assert.equal((await verifyAdminCredentials(null, 'admin@westbridge.edu', 'Password@2027')).ok, false);
  assert.equal((await verifyAdminCredentials(admin, 'wrong@x.edu', 'Password@2027')).ok, false);
  assert.equal((await verifyAdminCredentials(admin, 'admin@westbridge.edu', 'wrong')).ok, false);
  assert.equal((await verifyAdminCredentials(admin, 'ADMIN@westbridge.edu', 'Password@2027')).ok, true);
});

test('validateFacultyRegistrationInput and verifyFacultyCredentials check college and approval', async () => {
  const hash = await hashPassword('Faculty@2027', 'fac-salt');
  const existing: FacultyMember[] = [
    {
      id: 'fac-1',
      faculty_code: 'FAC-2026-01',
      college_id: 'col-1',
      full_name: 'Dr. Priya Nair',
      email: 'priya@wit.edu',
      phone: '555',
      department: 'CS',
      coordinator_role: 'Event Coordinator',
      is_approved: true,
      permissions: { canShareInfo: true, canCoordinateEvents: true, canCheckIn: true, canEditStudentPage: false },
      password_salt: 'fac-salt',
      password_hash: hash,
      created_at: '2026-12-01',
    },
    {
      id: 'fac-2',
      faculty_code: 'FAC-2026-02',
      college_id: 'col-2',
      full_name: 'Prof. Pending',
      email: 'pending@nse.edu',
      phone: '555',
      department: 'ME',
      coordinator_role: 'General Faculty',
      is_approved: false,
      permissions: { canShareInfo: true, canCoordinateEvents: false, canCheckIn: false, canEditStudentPage: false },
      password_salt: 'fac-salt',
      password_hash: hash,
      created_at: '2026-12-01',
    },
  ];

  const dup = validateFacultyRegistrationInput(
    {
      faculty_code: 'fac-2026-01',
      college_id: 'col-1',
      full_name: 'Dup',
      email: 'priya@wit.edu',
      phone: '',
      department: 'CS',
      coordinator_role: 'General Faculty',
      password: '123',
    },
    existing
  );
  assert.equal(dup.ok, false);
  assert.ok(dup.errors.length >= 3);

  const ok = await verifyFacultyCredentials(existing, 'col-1', 'fac-2026-01', 'Faculty@2027');
  assert.equal(ok.ok, true);

  const wrongCol = await verifyFacultyCredentials(existing, 'col-2', 'FAC-2026-01', 'Faculty@2027');
  assert.equal(wrongCol.ok, false);
  if (!wrongCol.ok) assert.equal(wrongCol.reason, 'wrong_college');

  const unapproved = await verifyFacultyCredentials(existing, 'col-2', 'pending@nse.edu', 'Faculty@2027');
  assert.equal(unapproved.ok, false);
  if (!unapproved.ok) assert.equal(unapproved.reason, 'not_approved');
});

test('getOnboardingStage enforces University Admin -> Faculty -> Student Ready sequence', () => {
  const admin: AdminAccount = {
    id: 'adm-1',
    full_name: 'Dr. Kavita Sharma',
    email: 'admin@university.edu',
    university_name: 'Pacific State University',
    university_code: 'PSU-CA-01',
    university_state: 'California',
    college_name: 'Westbridge Institute',
    college_code: 'WIT-104',
    password_salt: 's',
    password_hash: 'h',
    registered_at: '2026-12-23T00:00:00Z',
  };
  const faculty: FacultyMember = {
    id: 'fac-1',
    faculty_code: 'FAC-2027-01',
    college_id: 'col-1',
    full_name: 'Dr. Priya Nair',
    email: 'priya@wit.edu',
    phone: '555',
    department: 'Computer Science',
    coordinator_role: 'Event Coordinator',
    is_approved: true,
    permissions: { canShareInfo: true, canCoordinateEvents: true, canCheckIn: true, canEditStudentPage: false },
    password_salt: 's',
    password_hash: 'h',
    created_at: '2026-12-23T00:00:00Z',
  };

  assert.equal(getOnboardingStage(null, []), 'university_admin');
  assert.equal(getOnboardingStage(null, [faculty]), 'university_admin');
  assert.equal(getOnboardingStage(admin, []), 'faculty');
  assert.equal(getOnboardingStage(admin, [faculty]), 'student_ready');
});

test('validateAdminSetupInput validates university_name and university_code when provided', () => {
  const missingUni = validateAdminSetupInput({
    full_name: 'Dr. Kavita Sharma',
    university_name: 'PU',
    university_code: 'P',
    college_name: 'Westbridge Institute',
    college_code: 'WIT-104',
    email: 'admin@university.edu',
    password: 'Password@2027',
    confirm_password: 'Password@2027',
  });
  assert.equal(missingUni.ok, false);
  assert.ok(missingUni.errors.some((e) => e.toLowerCase().includes('university name')));
  assert.ok(missingUni.errors.some((e) => e.toLowerCase().includes('university code')));

  const validUni = validateAdminSetupInput({
    full_name: 'Dr. Kavita Sharma',
    university_name: 'Pacific State University',
    university_code: 'PSU-CA-01',
    college_name: 'Westbridge Institute',
    college_code: 'WIT-104',
    email: 'admin@university.edu',
    password: 'Password@2027',
    confirm_password: 'Password@2027',
  });
  assert.equal(validUni.ok, true);
});

test('formatDateDMY and formatDateTimeDMY format date/month/year with zero padding', () => {
  const sample = new Date(2026, 2, 5, 14, 7, 0).toISOString(); // 05/03/2026 02:07 PM local
  assert.equal(formatDateDMY(sample), '05/03/2026');
  assert.equal(formatDateTimeDMY(sample), '05/03/2026 · 02:07 PM');
  assert.equal(formatDateDMY('invalid-date'), '—');
});

test('college info RBAC restricts viewing strictly to Admin and controls faculty submission', () => {
  assert.equal(canViewCollegeInfoDirectory('admin'), true);
  assert.equal(canViewCollegeInfoDirectory('faculty'), false);
  assert.equal(canViewCollegeInfoDirectory('student'), false);

  const baseFaculty: FacultyMember = {
    id: 'f1',
    faculty_code: 'FAC-2027-01',
    college_id: 'col-1',
    full_name: 'Dr. Priya Nair',
    email: 'priya@wit.edu',
    phone: '555',
    department: 'CS',
    coordinator_role: 'Event Coordinator',
    is_approved: true,
    permissions: { canShareInfo: true, canCoordinateEvents: true, canCheckIn: true, canEditStudentPage: false },
    password_salt: 's',
    password_hash: 'h',
    created_at: '2026-12-27T10:00:00Z',
  };

  assert.equal(canSubmitCollegeInfo('admin', null), true);
  assert.equal(canSubmitCollegeInfo('student', null), false);
  assert.equal(canSubmitCollegeInfo('faculty', baseFaculty), true); // default allowed when undefined
  assert.equal(
    canSubmitCollegeInfo('faculty', { ...baseFaculty, permissions: { ...baseFaculty.permissions, canAddCollegeInfo: false } }),
    false
  );
  assert.equal(canSubmitCollegeInfo('faculty', { ...baseFaculty, is_approved: false }), false);
});

test('validateCollegeInfoInput and filterCollegeInfoForAdmin work properly', () => {
  const bad = validateCollegeInfoInput({ college_id: '', title: 'A', category: 'Profile', details: 'Hi' });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.length, 3);

  const entries: CollegeInfoEntry[] = [
    {
      id: 'ci-1',
      college_id: 'col-1',
      title: 'Admin Profile',
      category: 'Profile',
      details: 'Official campus block details.',
      added_by_id: 'adm-1',
      added_by_name: 'Dr. Kavita Sharma',
      added_by_role: 'admin',
      created_at: '2026-12-20T09:00:00Z',
    },
    {
      id: 'ci-2',
      college_id: 'col-1',
      title: 'Faculty Lab Report',
      category: 'Facilities',
      details: 'CS Lab upgraded to 60 seats.',
      added_by_id: 'f1',
      added_by_name: 'Dr. Priya Nair',
      added_by_role: 'faculty',
      added_by_code: 'FAC-2027-01',
      created_at: '2026-12-27T14:30:00Z',
    },
    {
      id: 'ci-3',
      college_id: 'col-2',
      title: 'Accreditation Docs',
      category: 'Accreditation',
      details: 'Renewed for 2027.',
      added_by_id: 'f2',
      added_by_name: 'Prof. Arjun',
      added_by_role: 'faculty',
      added_by_code: 'FAC-2027-02',
      created_at: '2026-12-25T11:00:00Z',
    },
  ];

  const allSorted = filterCollegeInfoForAdmin(entries, { collegeId: 'all', source: 'all', category: 'All' });
  assert.equal(allSorted[0].id, 'ci-2'); // newest first

  const onlyFacultyCol1 = filterCollegeInfoForAdmin(entries, {
    collegeId: 'col-1',
    source: 'faculty',
    category: 'All',
  });
  assert.equal(onlyFacultyCol1.length, 1);
  assert.equal(onlyFacultyCol1[0].id, 'ci-2');
});

test('lookupPreloadedFaculty and validatePreloadedFacultyInput support auto-fill by code or email', () => {
  const preloaded: PreloadedFaculty[] = [
    {
      id: 'pf-1',
      college_id: 'col-1',
      faculty_code: 'FAC-2027-01',
      full_name: 'Dr. Priya Nair',
      email: 'priya.nair@westbridge.edu',
      phone: '+1-555-0244',
      department: 'Computer Science',
      designation: 'Associate Professor',
      coordinator_role: 'Event Coordinator',
      is_registered: false,
      added_by_name: 'Admin',
      created_at: '2026-12-20T09:00:00Z',
    },
  ];
  assert.equal(lookupPreloadedFaculty(preloaded, 'fac-2027-01')?.full_name, 'Dr. Priya Nair');
  assert.equal(lookupPreloadedFaculty(preloaded, 'PRIYA.NAIR@westbridge.edu')?.faculty_code, 'FAC-2027-01');
  assert.equal(lookupPreloadedFaculty(preloaded, 'UNKNOWN'), null);

  const dup = validatePreloadedFacultyInput(
    {
      college_id: 'col-1',
      faculty_code: 'FAC-2027-01',
      full_name: 'Duplicate',
      email: 'priya.nair@westbridge.edu',
      phone: '',
      department: 'Computer Science',
      designation: '',
      coordinator_role: 'General Faculty',
    },
    preloaded,
    []
  );
  assert.equal(dup.ok, false);
  assert.ok(dup.errors.length >= 3);

  const ok = validatePreloadedFacultyInput(
    {
      college_id: 'col-2',
      faculty_code: 'FAC-2027-09',
      full_name: 'Prof. Kabir Sen',
      email: 'kabir@northgate.edu',
      phone: '+1-555-0888',
      department: 'Electronics',
      designation: 'Assistant Professor',
      coordinator_role: 'Department Coordinator',
    },
    preloaded,
    []
  );
  assert.equal(ok.ok, true);
});

test('canManageStudentRoster enforces RBAC and validateEssentialStudentInput allows optional password', () => {
  const faculty: FacultyMember = {
    id: 'f1',
    faculty_code: 'FAC-1',
    college_id: 'col-1',
    full_name: 'Dr. Priya Nair',
    email: 'priya@wit.edu',
    phone: '555',
    department: 'CS',
    coordinator_role: 'Event Coordinator',
    is_approved: true,
    permissions: { canShareInfo: true, canCoordinateEvents: true, canCheckIn: true, canEditStudentPage: false },
    password_salt: 's',
    password_hash: 'h',
    created_at: '2026-12-27T10:00:00Z',
  };
  assert.equal(canManageStudentRoster('admin', null), true);
  assert.equal(canManageStudentRoster('student', null), false);
  assert.equal(canManageStudentRoster('faculty', faculty), true);
  assert.equal(
    canManageStudentRoster('faculty', { ...faculty, permissions: { ...faculty.permissions, canManageStudents: false } }),
    false
  );
  assert.equal(canManageStudentRoster('faculty', { ...faculty, is_approved: false }), false);

  const noPw = validateEssentialStudentInput(
    {
      college_id: 'col-1',
      enrollment_no: 'EN2027CS201',
      full_name: 'Aarav Patel',
      email: 'aarav@wit.edu',
      phone: '+1-555-0111',
      department: 'Computer Science',
      current_semester: 2,
      batch_year: 2027,
      password: '',
    },
    []
  );
  assert.equal(noPw.ok, true);

  const shortPw = validateEssentialStudentInput(
    {
      college_id: 'col-1',
      enrollment_no: 'EN2027CS202',
      full_name: 'Aarav Patel',
      email: 'aarav2@wit.edu',
      phone: '',
      department: 'Computer Science',
      current_semester: 2,
      batch_year: 2027,
      password: '123',
    },
    []
  );
  assert.equal(shortPw.ok, false);
});

test('computeStudentLoginStats and filterStudentLoginRecords track login counts and recency', () => {
  const students: PreloadedStudent[] = [
    {
      id: 's1',
      college_id: 'col-1',
      enrollment_no: 'EN1',
      full_name: 'Maya Chen',
      email: 'maya@wit.edu',
      phone: '1',
      department: 'CS',
      current_semester: 5,
      batch_year: 2026,
      section: 'A',
      login_count: 3,
      last_login_at: '2026-12-26T09:15:00Z',
      is_registered: true,
    },
    {
      id: 's2',
      college_id: 'col-1',
      enrollment_no: 'EN2',
      full_name: 'Arjun Mehta',
      email: 'arjun@wit.edu',
      phone: '2',
      department: 'EC',
      current_semester: 5,
      batch_year: 2026,
      login_count: 1,
      last_login_at: '2026-12-27T11:30:00Z',
      is_registered: true,
    },
    {
      id: 's3',
      college_id: 'col-1',
      enrollment_no: 'EN3',
      full_name: 'Hannah Park',
      email: 'hannah@wit.edu',
      phone: '3',
      department: 'CV',
      current_semester: 3,
      batch_year: 2027,
      login_count: 0,
      is_registered: false,
    },
    {
      id: 's4',
      college_id: 'col-2',
      enrollment_no: 'EN4',
      full_name: 'Other Campus',
      email: 'other@nse.edu',
      phone: '4',
      department: 'ME',
      current_semester: 1,
      batch_year: 2027,
      login_count: 2,
      last_login_at: '2026-12-27T08:00:00Z',
      is_registered: true,
    },
  ];

  const col1Stats = computeStudentLoginStats(students, 'col-1');
  assert.equal(col1Stats.total, 3);
  assert.equal(col1Stats.loggedInCount, 2);
  assert.equal(col1Stats.notLoggedInCount, 1);
  assert.equal(col1Stats.totalLoginSessions, 4);

  const loggedInCol1 = filterStudentLoginRecords(students, {
    collegeId: 'col-1',
    status: 'logged_in',
    search: '',
  });
  assert.equal(loggedInCol1.length, 2);
  assert.equal(loggedInCol1[0].id, 's2'); // newest login first

  const pendingOnly = filterStudentLoginRecords(students, {
    collegeId: 'all',
    status: 'not_logged_in',
    search: 'hannah',
  });
  assert.equal(pendingOnly.length, 1);
  assert.equal(pendingOnly[0].id, 's3');
});

test('evaluatePasswordStrength scores passwords accurately from empty to strong', () => {
  const empty = evaluatePasswordStrength('');
  assert.equal(empty.score, 0);
  assert.equal(empty.label, 'Empty');

  const shortWeak = evaluatePasswordStrength('A1!b');
  assert.equal(shortWeak.score, 1);
  assert.equal(shortWeak.label, 'Weak');

  const fair = evaluatePasswordStrength('abcdef1');
  assert.equal(fair.score, 2);
  assert.equal(fair.label, 'Fair');

  const good = evaluatePasswordStrength('Abcdef1');
  assert.equal(good.score, 3);
  assert.equal(good.label, 'Good');

  const strong = evaluatePasswordStrength('Campus@2026');
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Strong');
  assert.deepEqual(strong.checks, {
    minLength: true,
    hasCaseMix: true,
    hasNumber: true,
    hasSymbol: true,
  });
});

test('buildEventIcsContent formats valid RFC 5545 calendar invite', () => {
  const ics = buildEventIcsContent({
    id: 'evt-1',
    title: 'InnovateX, 2027',
    description: 'Annual hackathon\nBring laptop',
    venue: 'Glass Atrium; Block A',
    date_time: '2027-02-15T10:00:00.000Z',
  }, 3);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('SUMMARY:InnovateX\\, 2027'));
  assert.ok(ics.includes('LOCATION:Glass Atrium\\; Block A'));
  assert.ok(ics.includes('DTSTART:20270215T100000Z'));
  assert.ok(ics.includes('DTEND:20270215T130000Z'));
});

test('getNextUpcomingEvent prioritizes registered upcoming events', () => {
  const now = new Date('2027-01-10T09:00:00Z').getTime();
  const events: CampusEvent[] = [
    {
      id: 'e-open',
      organizer_id: 'a1',
      college_id: 'c1',
      title: 'Open Talk',
      description: 'D',
      category: 'Workshop',
      department_tag: 'CS',
      date_time: '2027-01-12T09:00:00Z',
      venue: 'Hall A',
      registration_deadline: '2027-01-11T09:00:00Z',
      max_participants: 50,
      allow_team: false,
      max_team_size: 1,
      custom_form_fields: [],
      banner_image_url: '',
      scope: 'college',
      created_at: '2027-01-01T00:00:00Z',
    },
    {
      id: 'e-reg',
      organizer_id: 'a1',
      college_id: 'c1',
      title: 'My Hackathon',
      description: 'D',
      category: 'Technical',
      department_tag: 'CS',
      date_time: '2027-01-14T09:00:00Z',
      venue: 'Atrium',
      registration_deadline: '2027-01-12T09:00:00Z',
      max_participants: 50,
      allow_team: true,
      max_team_size: 4,
      custom_form_fields: [],
      banner_image_url: '',
      scope: 'college',
      created_at: '2027-01-01T00:00:00Z',
    },
  ];
  const regs: EventRegistration[] = [
    {
      id: 'r1',
      event_id: 'e-reg',
      student_id: 's1',
      enrollment_no: 'EN1',
      student_name: 'Maya',
      department: 'CS',
      registration_date: '2027-01-05',
      team_size: 1,
      custom_responses: {},
      ticket_qr_code: 'QR1',
      checked_in: false,
      checked_in_at: null,
      certificate_issued: false,
    },
  ];
  const picked = getNextUpcomingEvent(events, regs, 'EN1', now);
  assert.ok(picked);
  assert.equal(picked.event.id, 'e-reg');
  assert.equal(picked.isRegistered, true);
  assert.equal(picked.daysLeft, 4);
  assert.equal(picked.label, 'In 4 days');

  const fallback = getNextUpcomingEvent(events, [], 'EN2', now);
  assert.equal(fallback?.event.id, 'e-open');
  assert.equal(fallback?.isRegistered, false);
});

test('computeAttendanceStats and computeSgpa give accurate student guidance', () => {
  const safe = computeAttendanceStats(18, 20, 75);
  assert.equal(safe.status, 'safe');
  assert.equal(safe.percentage, 90);
  assert.equal(safe.canMiss, 4);

  const short = computeAttendanceStats(6, 10, 75);
  assert.equal(short.status, 'short');
  assert.equal(short.percentage, 60);
  assert.equal(short.mustAttend, 6);

  const gpa = computeSgpa([
    { credits: 4, gradePoint: 9 },
    { credits: 3, gradePoint: 10 },
    { credits: 3, gradePoint: 8 },
  ]);
  assert.equal(gpa.totalCredits, 10);
  assert.equal(gpa.sgpa, 9);
  assert.equal(gpa.percentageEst, 85.5);
});

test('canChangeStudentPassword and canChangeFacultyPassword restrict password changes strictly to Faculty and Admin', () => {
  const faculty: FacultyMember = {
    id: 'fac-1',
    faculty_code: 'FAC01',
    college_id: 'col-1',
    full_name: 'Prof. One',
    email: 'one@college.edu',
    phone: '555-0100',
    department: 'CS',
    coordinator_role: 'Event Coordinator',
    is_approved: true,
    permissions: {
      canShareInfo: true,
      canCoordinateEvents: true,
      canCheckIn: true,
      canEditStudentPage: false,
      canManageStudents: true,
      canManageFacultyPasswords: false,
    },
    password_salt: 's',
    password_hash: 'h',
    created_at: '2027-01-01T00:00:00Z',
  };

  // Student password changes
  assert.equal(canChangeStudentPassword('admin', null), true);
  assert.equal(canChangeStudentPassword('student', null), false);
  assert.equal(canChangeStudentPassword('faculty', faculty), true);
  assert.equal(
    canChangeStudentPassword('faculty', { ...faculty, is_approved: false }),
    false
  );
  assert.equal(
    canChangeStudentPassword('faculty', {
      ...faculty,
      permissions: { ...faculty.permissions, canManageStudents: false },
    }),
    false
  );

  // Faculty password changes
  assert.equal(canChangeFacultyPassword('admin', null, 'fac-2'), true);
  assert.equal(canChangeFacultyPassword('student', null, 'fac-1'), false);
  assert.equal(canChangeFacultyPassword('faculty', faculty, 'fac-1'), true);
  assert.equal(canChangeFacultyPassword('faculty', faculty, 'fac-2'), false);
  assert.equal(
    canChangeFacultyPassword(
      'faculty',
      {
        ...faculty,
        permissions: { ...faculty.permissions, canManageFacultyPasswords: true },
      },
      'fac-2'
    ),
    true
  );
  assert.equal(
    canChangeFacultyPassword(
      'faculty',
      {
        ...faculty,
        is_approved: false,
        permissions: { ...faculty.permissions, canManageFacultyPasswords: true },
      },
      'fac-1'
    ),
    false
  );
});






