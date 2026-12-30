import React from 'react';
import {
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  QrCode,
  Settings,
  Share2,
  Sun,
  Terminal,
  Ticket,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ActiveSection, StudentPageConfig, UserRole } from '../types/campus';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  id: ActiveSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getNavItems(
  role: UserRole,
  studentPageConfig: StudentPageConfig,
  canFacultyEditStudentPage: boolean
): NavItem[] {
  if (role === 'student') {
    const list: NavItem[] = [];
    if (studentPageConfig.show_notice_board || studentPageConfig.show_shared_info) {
      list.push({ id: 'home', label: 'Notice Board', shortLabel: 'Notices', icon: Home });
    }
    if (studentPageConfig.show_events) {
      list.push({ id: 'events', label: 'Events', shortLabel: 'Events', icon: CalendarDays });
    }
    if (studentPageConfig.show_tickets) {
      list.push({ id: 'tickets', label: 'My Tickets', shortLabel: 'Tickets', icon: Ticket });
    }
    if (studentPageConfig.show_id_card) {
      list.push({ id: 'id_card', label: 'Digital ID', shortLabel: 'ID Card', icon: CreditCard });
    }
    if (studentPageConfig.show_utilities) {
      list.push({ id: 'utilities', label: 'Utilities', shortLabel: 'Help', icon: MessageSquare });
    }
    return list.length > 0
      ? list
      : [{ id: 'home', label: 'Notice Board', shortLabel: 'Notices', icon: Home }];
  }

  if (role === 'faculty') {
    const list: NavItem[] = [
      { id: 'faculty_home', label: 'Coordinator Desk', shortLabel: 'Desk', icon: LayoutDashboard },
      { id: 'faculty_students', label: 'Students & Logins', shortLabel: 'Students', icon: Users },
      { id: 'faculty_share', label: 'Share Info', shortLabel: 'Share', icon: Share2 },
      { id: 'faculty_college_info', label: 'College Info (Private)', shortLabel: 'Col. Info', icon: Building2 },
      { id: 'faculty_events', label: 'Events', shortLabel: 'Events', icon: CalendarDays },
      { id: 'faculty_attendance', label: 'Check-In', shortLabel: 'Check-in', icon: CheckSquare },
    ];
    if (canFacultyEditStudentPage) {
      list.push({ id: 'student_page_editor', label: 'Edit Student Page', shortLabel: 'Student UI', icon: PenSquare });
    }
    return list;
  }

  // Unified full-access Admin navigation
  return [
    { id: 'dashboard', label: 'Overview', shortLabel: 'Stats', icon: LayoutDashboard },
    { id: 'uni_colleges', label: 'Colleges', shortLabel: 'Colleges', icon: Building2 },
    { id: 'students', label: 'Students & CSV', shortLabel: 'Students', icon: Users },
    { id: 'faculty_admin', label: 'Faculty & Access', shortLabel: 'Faculty', icon: UserCheck },
    { id: 'events_admin', label: 'Event Builder', shortLabel: 'Events', icon: CalendarDays },
    { id: 'notices_admin', label: 'Notices', shortLabel: 'Notices', icon: Megaphone },
    { id: 'shared_info_admin', label: 'Shared Info', shortLabel: 'Info', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', shortLabel: 'Check-in', icon: CheckSquare },
    { id: 'student_page_editor', label: 'Student Page', shortLabel: 'Student UI', icon: PenSquare },
    { id: 'admin_settings', label: 'Admin Access', shortLabel: 'Settings', icon: Settings },
  ];
}

const SHARED_NAV: NavItem[] = [
  { id: 'studio', label: 'Poster Studio', shortLabel: 'Studio', icon: Layers },
  { id: 'platform', label: 'Schema & Builds', shortLabel: 'Export', icon: Terminal },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  faculty: 'Faculty Coordinator',
  admin: 'Admin (Full Access)',
};

interface SidebarProps {
  role: UserRole;
  section: ActiveSection;
  collapsed: boolean;
  isDark: boolean;
  studentPageConfig: StudentPageConfig;
  canFacultyEditStudentPage: boolean;
  onToggleCollapse: () => void;
  onSectionChange: (section: ActiveSection) => void;
  onToggleTheme: () => void;
  onOpenStudentLookup: () => void;
  onLogout: () => void;
  activeStudentName: string;
  onDownloadSnapshot?: () => void;
  onStayInWeb?: () => void;
}

export const DesktopSidebar: React.FC<SidebarProps> = ({
  role,
  section,
  collapsed,
  isDark,
  studentPageConfig,
  canFacultyEditStudentPage,
  onToggleCollapse,
  onSectionChange,
  onToggleTheme,
  onOpenStudentLookup,
  onLogout,
  activeStudentName,
  onDownloadSnapshot,
  onStayInWeb,
}) => {
  const roleItems = getNavItems(role, studentPageConfig, canFacultyEditStudentPage);

  return (
    <aside
      className={`hidden md:flex flex-col sticky top-0 h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-[width] duration-200 shrink-0 ${
        collapsed ? 'w-[72px]' : 'w-[268px]'
      }`}
      aria-label="Primary sidebar navigation"
    >
      {/* Brand Row */}
      <div className="flex items-center justify-between gap-2 h-16 px-4 border-b border-slate-200 dark:border-slate-800">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 dark:border-white/20 flex items-center justify-center shrink-0">
              <GraduationCap className="h-4.5 w-4.5 text-teal-600" />
            </div>
            <span className="font-display text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              CampusCore
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="h-4.5 w-4.5" /> : <PanelLeftClose className="h-4.5 w-4.5" />}
        </button>
      </div>

      {/* Signed-in Role Badge */}
      {!collapsed && (
        <div className="px-3 pt-4 pb-2">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Signed in as
            </p>
            <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
              {ROLE_LABELS[role]}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-2.5 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
              Workspace
            </p>
          )}
          {roleItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-2.5 h-10 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        {(role === 'admin' || role === 'faculty') && (
          <div className="space-y-1 pt-4 border-t border-slate-100 dark:border-slate-800">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                Tools & Export
              </p>
            )}
            {SHARED_NAV.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSectionChange(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 rounded-lg px-2.5 h-10 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        )}
      </nav>

      {/* Bottom Controls */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        {!collapsed && (
          <PWAInstallButton
            onDownloadSnapshot={onDownloadSnapshot}
            onStayInWeb={onStayInWeb}
          />
        )}
        {!collapsed && role === 'student' && (
          <button
            type="button"
            onClick={onOpenStudentLookup}
            className="w-full flex items-center justify-between gap-2 px-2.5 h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="truncate">{activeStudentName}</span>
            <QrCode className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className={`w-full flex items-center gap-2.5 rounded-lg h-9 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
          {!collapsed && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
        </button>
        <button
          type="button"
          onClick={onLogout}
          aria-label="Log out"
          className={`w-full flex items-center gap-2.5 rounded-lg h-9 px-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </aside>
  );
};

interface MobileBottomNavProps {
  role: UserRole;
  section: ActiveSection;
  studentPageConfig: StudentPageConfig;
  canFacultyEditStudentPage: boolean;
  onSectionChange: (section: ActiveSection) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  role,
  section,
  studentPageConfig,
  canFacultyEditStudentPage,
  onSectionChange,
}) => {
  const items = getNavItems(role, studentPageConfig, canFacultyEditStudentPage).slice(0, 5);

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1"
      aria-label="Mobile bottom navigation"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = section === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSectionChange(item.id)}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-lg px-2 py-1 transition-colors ${
              active
                ? 'text-indigo-700 dark:text-indigo-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="mt-1 text-[11px] font-medium leading-none whitespace-nowrap">
              {item.shortLabel}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export const SECTION_TITLES: Record<ActiveSection, string> = {
  home: 'Notice Board',
  events: 'Campus Events',
  tickets: 'My Tickets & Certificates',
  id_card: 'Digital Student ID',
  utilities: 'Student Utilities',
  faculty_home: 'Coordinator Desk',
  faculty_students: 'Students & Login Tracker',
  faculty_share: 'Share Information',
  faculty_college_info: 'Submit College Info (Admin-Only)',
  faculty_events: 'Coordinate Events',
  faculty_attendance: 'Attendance Check-In',
  dashboard: 'Admin Dashboard',
  uni_colleges: 'Affiliated Colleges',
  students: 'Student Onboarding',
  faculty_admin: 'Faculty & Access Control',
  events_admin: 'Event & Form Builder',
  notices_admin: 'Notice Publisher',
  shared_info_admin: 'Shared Info Hub',
  attendance: 'Live Attendance Tracker',
  student_page_editor: 'Student Page Editor',
  admin_settings: 'Admin Access & Settings',
  studio: 'Editable Poster Studio',
  platform: 'Schema & Cross-Platform Builds',
};

export const QuickSectionIcon: React.FC<{ section: ActiveSection; className?: string }> = ({ section, className }) => {
  if (section === 'platform') return <ClipboardList className={className} />;
  return <GraduationCap className={className} />;
};
