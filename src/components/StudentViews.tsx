import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CalendarPlus,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  IdCard,
  MapPin,
  Megaphone,
  RotateCcw,
  Search,
  Sparkles,
  Ticket,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  CampusEvent,
  EventCategory,
  EventRegistration,
  Notice,
  SharedResource,
  StudentPageConfig,
  StudentProfile,
} from '../types/campus';
import {
  buildEventIcsContent,
  filterNotices,
  formatDateDMY,
  formatStudentWelcome,
  getNextUpcomingEvent,
  type NoticeFilterTab,
} from '../utils/campusLogic';

function downloadEventIcs(event: CampusEvent) {
  const ics = buildEventIcsContent(event);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'campus-event';
  a.href = url;
  a.download = `${slug}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function readSavedIds(storageKey: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeSavedIds(storageKey: string, ids: string[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

interface NoticeBoardViewProps {
  notices: Notice[];
  student: StudentProfile;
  collegeName: string;
  events: CampusEvent[];
  registrations: EventRegistration[];
  sharedResources: SharedResource[];
  studentPageConfig: StudentPageConfig;
  onMarkRead: (noticeId: string) => void;
  onMarkAllRead?: () => void;
  onJumpToEvents: () => void;
  onJumpToId: () => void;
  onJumpToTickets?: () => void;
  onJumpToUtilities?: () => void;
}

export const NoticeBoardView: React.FC<NoticeBoardViewProps> = ({
  notices,
  student,
  collegeName,
  events,
  registrations,
  sharedResources,
  studentPageConfig,
  onMarkRead,
  onMarkAllRead,
  onJumpToEvents,
  onJumpToId,
  onJumpToTickets,
  onJumpToUtilities,
}) => {
  const [tab, setTab] = useState<NoticeFilterTab>('all');
  const [search, setSearch] = useState('');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const storageKey = `cc_saved_notices_${student.id}`;
  const [savedNoticeIds, setSavedNoticeIds] = useState<string[]>(() => readSavedIds(storageKey));

  useEffect(() => {
    setSavedNoticeIds(readSavedIds(`cc_saved_notices_${student.id}`));
  }, [student.id]);

  const toggleSaveNotice = (noticeId: string) => {
    setSavedNoticeIds((prev) => {
      const next = prev.includes(noticeId) ? prev.filter((id) => id !== noticeId) : [...prev, noticeId];
      writeSavedIds(storageKey, next);
      return next;
    });
  };

  const handleCopyNotice = async (notice: Notice) => {
    const text = `${notice.title}\n${notice.content}\n— ${notice.author_name}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback not required; visual feedback still confirms tap
    }
    setCopiedId(notice.id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === notice.id ? null : cur));
    }, 1800);
  };

  const filtered = useMemo(() => {
    const base = filterNotices(notices, tab, search, student.department);
    return base.filter((n) => {
      if (urgentOnly && n.priority !== 'urgent') return false;
      if (savedOnly && !savedNoticeIds.includes(n.id)) return false;
      return true;
    });
  }, [notices, tab, search, student.department, urgentOnly, savedOnly, savedNoticeIds]);

  const collegeResources = useMemo(
    () =>
      sharedResources.filter(
        (r) =>
          (r.college_id === student.college_id || !r.college_id) &&
          (r.department === 'All Departments' || r.department === student.department)
      ),
    [sharedResources, student.college_id, student.department]
  );

  const unreadCount = notices.filter((n) => !n.read_by.includes(student.id)).length;
  const myTicketCount = registrations.filter((r) => r.enrollment_no === student.enrollment_no).length;
  const urgentCount = notices.filter((n) => n.priority === 'urgent').length;
  const nextEventInfo = useMemo(
    () => getNextUpcomingEvent(events, registrations, student.enrollment_no),
    [events, registrations, student.enrollment_no]
  );

  const tabs: Array<{ id: NoticeFilterTab; label: string }> = [
    { id: 'all', label: 'All Notices' },
    { id: 'university', label: 'University Circulars' },
    { id: 'college', label: 'College Notices' },
    { id: 'department', label: 'Department Alerts' },
  ];

  const bannerClasses =
    studentPageConfig.accent_theme === 'teal'
      ? 'border-teal-200 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 text-teal-950 dark:text-teal-100'
      : studentPageConfig.accent_theme === 'slate'
      ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100'
      : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100';

  const primaryBtnClasses =
    studentPageConfig.accent_theme === 'teal'
      ? 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500'
      : studentPageConfig.accent_theme === 'slate'
      ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white'
      : 'bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500';

  const resetNoticeFilters = () => {
    setTab('all');
    setSearch('');
    setUrgentOnly(false);
    setSavedOnly(false);
  };

  return (
    <div className="space-y-7">
      {/* Editable Pinned Announcement Banner */}
      {studentPageConfig.pinned_banner_enabled && studentPageConfig.pinned_banner_text.trim() && (
        <div className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-sm ${bannerClasses}`}>
          <Megaphone className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="font-medium leading-snug">{studentPageConfig.pinned_banner_text}</p>
        </div>
      )}

      {/* Greeting Header & Quiet Summary Strip */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
            {student.department} · Semester {student.semester} · ID {student.enrollment_no}
          </p>
          <h2 className="mt-1.5 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
            {formatStudentWelcome(studentPageConfig.welcome_heading, student.full_name.split(' ')[0], collegeName)}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {studentPageConfig.welcome_subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {studentPageConfig.show_events && (
            <button
              type="button"
              onClick={onJumpToEvents}
              className={`h-10 px-4 rounded-lg text-white text-sm font-medium transition-colors whitespace-nowrap btn-press ${primaryBtnClasses}`}
            >
              Explore Events
            </button>
          )}
          {studentPageConfig.show_id_card && (
            <button
              type="button"
              onClick={onJumpToId}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Open Digital ID
            </button>
          )}
        </div>
      </section>

      {/* One-Tap Student Quick Access Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={onJumpToEvents}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 transition-all card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <Calendar className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            <span className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {events.length}
            </span>
          </div>
          <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">Events</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Browse & register</p>
        </button>

        <button
          type="button"
          onClick={onJumpToTickets ?? onJumpToEvents}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50/30 dark:hover:bg-teal-950/20 transition-all card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <Ticket className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
            <span className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {myTicketCount}
            </span>
          </div>
          <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">My Tickets</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">QR passes & certs</p>
        </button>

        <button
          type="button"
          onClick={onJumpToId}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 transition-all card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <IdCard className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            <span className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
              Offline
            </span>
          </div>
          <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">Digital ID</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Gate & library QR</p>
        </button>

        <button
          type="button"
          onClick={onJumpToUtilities ?? onJumpToEvents}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50/30 dark:hover:bg-teal-950/20 transition-all card-hover-lift"
        >
          <div className="flex items-center justify-between">
            <Wrench className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
            <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
          </div>
          <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">Study & Help</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Attendance, GPA, FAQ</p>
        </button>
      </div>

      {/* Next Upcoming Event Countdown Strip */}
      {nextEventInfo && studentPageConfig.show_events && (
        <section className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/70 bg-gradient-to-r from-indigo-50/90 via-white to-teal-50/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-teal-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300">
                <Clock className="h-3.5 w-3.5" />
                {nextEventInfo.label}
              </span>
              <span className="text-slate-400">·</span>
              <span className="font-medium text-teal-700 dark:text-teal-300">
                {nextEventInfo.isRegistered ? 'You are registered' : 'Next open event'}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                {formatDateDMY(nextEventInfo.event.date_time)}
              </span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {nextEventInfo.event.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{nextEventInfo.event.venue}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadEventIcs(nextEventInfo.event)}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Save to Calendar
            </button>
            <button
              type="button"
              onClick={nextEventInfo.isRegistered && onJumpToTickets ? onJumpToTickets : onJumpToEvents}
              className="h-9 px-3.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap"
            >
              {nextEventInfo.isRegistered ? 'Open Ticket' : 'Open Events'}
            </button>
          </div>
        </section>
      )}

      {/* Metrics Row (Single Elevation, Tabular Numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Unread notices', value: unreadCount },
          { label: 'Urgent alerts', value: urgentCount },
          { label: 'Saved notices', value: savedNoticeIds.length },
          { label: 'Total circulars', value: notices.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Notice Board Controls */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter notices by level"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80"
          >
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <label htmlFor="notice-search" className="sr-only">
              Search notices
            </label>
            <input
              id="notice-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notices or departments…"
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Quick filter toggles & Mark All Read */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={urgentOnly}
              onClick={() => setUrgentOnly((v) => !v)}
              className={`h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                urgentOnly
                  ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              Urgent only ({urgentCount})
            </button>
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((v) => !v)}
              className={`h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                savedOnly
                  ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved ({savedNoticeIds.length})
            </button>
          </div>

          {unreadCount > 0 && onMarkAllRead && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 text-xs font-medium hover:bg-teal-100/70 dark:hover:bg-teal-900/50 whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read ({unreadCount})
            </button>
          )}
        </div>

        {/* Clean Hairline Notice List */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {savedOnly && savedNoticeIds.length === 0
                ? 'No saved notices yet. Tap Save on any notice to bookmark it here.'
                : 'No notices match your current filter or search term.'}
            </p>
            {(tab !== 'all' || search || urgentOnly || savedOnly) && (
              <button
                type="button"
                onClick={resetNoticeFilters}
                className="h-8 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((notice) => {
              const isRead = notice.read_by.includes(student.id);
              const isSaved = savedNoticeIds.includes(notice.id);
              const isCopied = copiedId === notice.id;
              const roleLabel =
                notice.sender_role === 'university'
                  ? 'University Circular'
                  : notice.sender_role === 'college'
                  ? 'College Notice'
                  : `${notice.department ?? 'Department'} Alert`;
              return (
                <article key={notice.id} className="p-5 md:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className={notice.priority === 'urgent' ? 'font-semibold text-rose-700 dark:text-rose-400' : 'font-medium text-slate-600 dark:text-slate-300'}>
                        {notice.priority === 'urgent' ? 'Urgent' : 'Normal'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{roleLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{notice.author_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(notice.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {notice.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {notice.content}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                      {notice.read_by.length} read receipt{notice.read_by.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="shrink-0 flex flex-wrap sm:flex-col items-center sm:items-end gap-2">
                    {isRead ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap py-1.5">
                        <Check className="h-3.5 w-3.5" />
                        Acknowledged
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMarkRead(notice.id)}
                        className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        Mark as read
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSaveNotice(notice.id)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? 'Remove saved notice' : 'Save notice'}
                        className={`h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border text-[11px] font-medium transition-colors ${
                          isSaved
                            ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyNotice(notice)}
                        aria-label="Copy notice text"
                        className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-teal-600" />
                            <span className="text-teal-700 dark:text-teal-300">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Faculty Shared Information Feed (controlled by Admin / authorized Faculty) */}
      {studentPageConfig.show_shared_info && collegeResources.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Faculty Updates & Shared Resources
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {collegeResources.map((res) => (
              <article
                key={res.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-2 card-hover-lift"
              >
                <p className="text-[11px] font-medium text-teal-700 dark:text-teal-300">
                  {res.category} · {res.department}
                </p>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {res.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                  {res.content}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                  <span>Shared by {res.author_name}</span>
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
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

interface EventDiscoveryViewProps {
  events: CampusEvent[];
  registrations: EventRegistration[];
  student: StudentProfile;
  onSelectRegister: (event: CampusEvent) => void;
}

const EventBannerImage: React.FC<{ event: CampusEvent }> = ({ event }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !event.banner_image_url) {
    return (
      <div className="aspect-[16/9] w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-teal-900 flex flex-col justify-end p-5">
        <span className="text-xs font-medium text-teal-200">{event.category}</span>
        <span className="mt-1 text-base font-semibold text-white line-clamp-2">{event.title}</span>
      </div>
    );
  }

  return (
    <div className="aspect-[16/9] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
      <img
        src={event.banner_image_url}
        alt={`${event.title} banner`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
};

type EventSortKey = 'soonest' | 'popular' | 'spots_left';

export const EventDiscoveryView: React.FC<EventDiscoveryViewProps> = ({
  events,
  registrations,
  student,
  onSelectRegister,
}) => {
  const [category, setCategory] = useState<'All' | EventCategory>('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<EventSortKey>('soonest');
  const [savedOnly, setSavedOnly] = useState(false);
  const storageKey = `cc_saved_events_${student.id}`;
  const [savedEventIds, setSavedEventIds] = useState<string[]>(() => readSavedIds(storageKey));

  useEffect(() => {
    setSavedEventIds(readSavedIds(`cc_saved_events_${student.id}`));
  }, [student.id]);

  const toggleSaveEvent = (eventId: string) => {
    setSavedEventIds((prev) => {
      const next = prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId];
      writeSavedIds(storageKey, next);
      return next;
    });
  };

  const categories: Array<'All' | EventCategory> = ['All', 'Technical', 'Cultural', 'Sports', 'Workshop'];

  const regCountByEvent = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrations) {
      map.set(r.event_id, (map.get(r.event_id) ?? 0) + 1);
    }
    return map;
  }, [registrations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = events.filter((e) => {
      if (category !== 'All' && e.category !== category) return false;
      if (savedOnly && !savedEventIds.includes(e.id)) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.department_tag.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'popular') {
        return (regCountByEvent.get(b.id) ?? 0) - (regCountByEvent.get(a.id) ?? 0);
      }
      if (sortBy === 'spots_left') {
        const leftA = a.max_participants - (regCountByEvent.get(a.id) ?? 0);
        const leftB = b.max_participants - (regCountByEvent.get(b.id) ?? 0);
        return leftB - leftA;
      }
      return new Date(a.date_time).getTime() - new Date(b.date_time).getTime();
    });
  }, [events, category, savedOnly, savedEventIds, search, sortBy, regCountByEvent]);

  const resetEventFilters = () => {
    setCategory('All');
    setSearch('');
    setSortBy('soonest');
    setSavedOnly(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Event Discovery & Registration</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            One-click registration auto-fills your student record and generates an offline QR pass immediately.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <label htmlFor="event-search" className="sr-only">
            Search events
          </label>
          <input
            id="event-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events or venues…"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter events by category"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80"
        >
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((v) => !v)}
            className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              savedOnly
                ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved ({savedEventIds.length})
          </button>

          <label htmlFor="event-sort" className="sr-only">
            Sort events
          </label>
          <select
            id="event-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as EventSortKey)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="soonest">Sort: Soonest</option>
            <option value="popular">Sort: Most Popular</option>
            <option value="spots_left">Sort: Most Spots Left</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {savedOnly && savedEventIds.length === 0
              ? 'No saved events yet. Tap Save on any event card to keep it handy.'
              : 'No events match your current filters or search.'}
          </p>
          <button
            type="button"
            onClick={resetEventFilters}
            className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((event) => {
            const eventRegs = registrations.filter((r) => r.event_id === event.id);
            const isRegistered = eventRegs.some((r) => r.enrollment_no === student.enrollment_no);
            const isFull = eventRegs.length >= event.max_participants;
            const isSaved = savedEventIds.includes(event.id);
            const fillPct =
              event.max_participants > 0
                ? Math.min(100, Math.round((eventRegs.length / event.max_participants) * 100))
                : 0;
            const spotsLeft = Math.max(0, event.max_participants - eventRegs.length);

            return (
              <article
                key={event.id}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
              >
                <div className="relative">
                  <EventBannerImage event={event} />
                  <button
                    type="button"
                    onClick={() => toggleSaveEvent(event.id)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
                    className={`absolute top-3 right-3 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition-colors ${
                      isSaved
                        ? 'bg-indigo-700 border-indigo-600 text-white'
                        : 'bg-white/90 dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white'
                    }`}
                  >
                    {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {event.category} · {event.department_tag} · {event.scope === 'university' ? 'University-wide' : 'College Event'}
                    </p>
                    <h3 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {event.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                      {event.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {new Date(event.date_time).toLocaleDateString(undefined, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{event.venue}</span>
                      </p>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            {eventRegs.length} / {event.max_participants} filled
                          </span>
                          <span className={spotsLeft <= 10 && spotsLeft > 0 ? 'font-medium text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}>
                            {isFull ? 'Waitlist full' : `${spotsLeft} spots left`}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              fillPct >= 90 ? 'bg-rose-500' : fillPct >= 65 ? 'bg-amber-500' : 'bg-teal-600'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isRegistered ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                          <CheckCircle2 className="h-4 w-4" />
                          Registered
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          By {new Date(event.registration_deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadEventIcs(event)}
                        title="Add event to calendar (.ics)"
                        aria-label={`Save ${event.title} to calendar`}
                        className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Calendar</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isRegistered && isFull}
                        onClick={() => onSelectRegister(event)}
                        className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          isRegistered
                            ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            : 'bg-indigo-700 text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-50'
                        }`}
                      >
                        {isRegistered ? 'View Details' : isFull ? 'Full' : 'Register Now'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

