export type UserRole = 'student' | 'faculty' | 'admin';

export type NoticeSenderRole = 'university' | 'college' | 'department';
export type NoticePriority = 'urgent' | 'normal';
export type EventCategory = 'Technical' | 'Cultural' | 'Sports' | 'Workshop';
export type CustomFieldType = 'text' | 'dropdown' | 'checkbox';

export type FacultyCoordinatorRole =
  | 'Event Coordinator'
  | 'Notice & Info Coordinator'
  | 'Department Coordinator'
  | 'General Faculty';

export interface FacultyPermissions {
  canShareInfo: boolean;
  canCoordinateEvents: boolean;
  canCheckIn: boolean;
  canEditStudentPage: boolean;
  canAddCollegeInfo?: boolean;
  canManageStudents?: boolean;
  canManageFacultyPasswords?: boolean;
}

export interface AdminAccount {
  id: string;
  full_name: string;
  email: string;
  university_name?: string;
  university_code?: string;
  university_state?: string;
  college_name: string;
  college_code: string;
  password_salt: string;
  password_hash: string;
  registered_at: string;
}

export interface PreloadedFaculty {
  id: string;
  college_id: string;
  faculty_code: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  coordinator_role: FacultyCoordinatorRole;
  office_location?: string;
  employee_id?: string;
  is_registered: boolean;
  added_by_name: string;
  created_at: string;
}

export interface FacultyMember {
  id: string;
  faculty_code: string;
  college_id: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  designation?: string;
  office_location?: string;
  employee_id?: string;
  coordinator_role: FacultyCoordinatorRole;
  is_approved: boolean;
  permissions: FacultyPermissions;
  password_salt: string;
  password_hash: string;
  created_at: string;
}

export interface SharedResource {
  id: string;
  college_id: string;
  department: string;
  title: string;
  category: 'Study Material' | 'Event Brief' | 'Schedule' | 'Announcement' | 'Resource Link';
  content: string;
  link_url?: string;
  author_name: string;
  author_role: 'admin' | 'faculty';
  created_at: string;
}

export type StudentPageEditorMode = 'admin_only' | 'approved_faculty' | 'selected_faculty';

export interface StudentPageConfig {
  welcome_heading: string;
  welcome_subtitle: string;
  pinned_banner_enabled: boolean;
  pinned_banner_text: string;
  accent_theme: 'indigo' | 'teal' | 'slate';
  show_notice_board: boolean;
  show_events: boolean;
  show_tickets: boolean;
  show_id_card: boolean;
  show_utilities: boolean;
  show_shared_info: boolean;
  editor_mode: StudentPageEditorMode;
  last_updated_by: string;
  last_updated_role: 'admin' | 'faculty';
  last_updated_at: string;
}

export interface University {
  id: string;
  name: string;
  state: string;
  university_code: string;
  created_at: string;
}

export interface College {
  id: string;
  name: string;
  college_code: string;
  university_id: string;
  address: string;
  admin_email: string;
  is_approved: boolean;
  created_at: string;
}

export type CollegeInfoCategory =
  | 'Profile'
  | 'Facilities'
  | 'Departments'
  | 'Accreditation'
  | 'Contacts'
  | 'Compliance'
  | 'General';

export interface CollegeInfoEntry {
  id: string;
  college_id: string;
  title: string;
  category: CollegeInfoCategory;
  details: string;
  contact_or_location?: string;
  added_by_id: string;
  added_by_name: string;
  added_by_role: 'admin' | 'faculty';
  added_by_code?: string;
  created_at: string;
}

export interface PreloadedStudent {
  id: string;
  college_id: string;
  enrollment_no: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  current_semester: number;
  batch_year: number;
  section?: string;
  roll_number?: string;
  guardian_phone?: string;
  blood_group?: string;
  address?: string;
  added_by_name?: string;
  added_by_role?: 'admin' | 'faculty';
  added_at?: string;
  login_count?: number;
  last_login_at?: string;
  is_registered: boolean;
  password_salt?: string;
  password_hash?: string;
}

export interface StudentLoginEvent {
  id: string;
  student_id: string;
  college_id: string;
  enrollment_no: string;
  student_name: string;
  department: string;
  semester: number;
  section?: string;
  login_at: string;
}

export interface AuthSession {
  role: UserRole;
  student_id: string | null;
  faculty_id: string | null;
  email: string;
  display_name: string;
  logged_in_at: string;
}

export interface StudentProfile {
  id: string;
  enrollment_no: string;
  college_id: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  semester: number;
  batch_year: number;
  section?: string;
  roll_number?: string;
  guardian_phone?: string;
  blood_group?: string;
  address?: string;
  avatar_url: string;
  qr_code_value: string;
  verified_at: string;
}

export interface Notice {
  id: string;
  sender_role: NoticeSenderRole;
  university_id: string;
  college_id: string | null;
  department: string | null;
  title: string;
  content: string;
  priority: NoticePriority;
  author_name: string;
  created_at: string;
  read_by: string[];
}

export interface CustomFormField {
  id: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface CampusEvent {
  id: string;
  organizer_id: string;
  college_id: string | null;
  title: string;
  description: string;
  category: EventCategory;
  department_tag: string;
  date_time: string;
  venue: string;
  registration_deadline: string;
  max_participants: number;
  allow_team: boolean;
  max_team_size: number;
  custom_form_fields: CustomFormField[];
  banner_image_url: string;
  poster_svg?: string;
  scope: 'university' | 'college';
  created_at: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  student_id: string;
  enrollment_no: string;
  student_name: string;
  department: string;
  registration_date: string;
  team_name?: string;
  team_size: number;
  custom_responses: Record<string, string | boolean>;
  ticket_qr_code: string;
  checked_in: boolean;
  checked_in_at: string | null;
  certificate_issued: boolean;
}

export interface FeedbackPoll {
  id: string;
  college_id: string;
  question: string;
  options: string[];
  expires_at: string;
  created_at: string;
}

export interface PollVote {
  id: string;
  poll_id: string;
  student_id: string;
  selected_option: string;
  created_at: string;
}

export interface Grievance {
  id: string;
  student_id: string | null;
  student_label: string;
  college_id: string;
  category: 'Academics' | 'Infrastructure' | 'Hostel & Dining' | 'Events' | 'Safety' | 'General';
  message: string;
  status: 'Submitted' | 'In Review' | 'Resolved';
  is_anonymous: boolean;
  created_at: string;
}

export interface CampusClub {
  id: string;
  name: string;
  category: string;
  lead_name: string;
  member_count: number;
  next_meeting: string;
  summary: string;
  joined: boolean;
}

export interface CampusState {
  adminAccount: AdminAccount | null;
  universities: University[];
  colleges: College[];
  collegeInfoEntries: CollegeInfoEntry[];
  preloadedFaculty: PreloadedFaculty[];
  preloadedStudents: PreloadedStudent[];
  studentLoginEvents: StudentLoginEvent[];
  facultyMembers: FacultyMember[];
  sharedResources: SharedResource[];
  studentPageConfig: StudentPageConfig;
  activeStudent: StudentProfile;
  notices: Notice[];
  events: CampusEvent[];
  registrations: EventRegistration[];
  polls: FeedbackPoll[];
  pollVotes: PollVote[];
  grievances: Grievance[];
  clubs: CampusClub[];
}

export type StudentSection = 'home' | 'events' | 'tickets' | 'id_card' | 'utilities';
export type FacultySection =
  | 'faculty_home'
  | 'faculty_students'
  | 'faculty_share'
  | 'faculty_college_info'
  | 'faculty_events'
  | 'faculty_attendance'
  | 'student_page_editor';
export type AdminSection =
  | 'dashboard'
  | 'uni_colleges'
  | 'students'
  | 'faculty_admin'
  | 'events_admin'
  | 'notices_admin'
  | 'shared_info_admin'
  | 'attendance'
  | 'student_page_editor'
  | 'admin_settings';
export type SharedSection = 'studio' | 'platform';
export type ActiveSection = StudentSection | FacultySection | AdminSection | SharedSection;
