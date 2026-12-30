import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Maximize2,
  Printer,
  ShieldCheck,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import type { CampusEvent, College, EventRegistration, PreloadedStudent, StudentProfile } from '../types/campus';
import { buildEventIcsContent, lookupPreloadedStudent } from '../utils/campusLogic';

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

interface DigitalIdCardProps {
  student: StudentProfile;
  college: College;
  onOpenLookup: () => void;
}

export const DigitalIdCardView: React.FC<DigitalIdCardProps> = ({ student, college, onOpenLookup }) => {
  const [imgError, setImgError] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);

  useEffect(() => {
    if (!qrZoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrZoomOpen]);

  const handleCopyEnrollment = async () => {
    try {
      await navigator.clipboard.writeText(student.enrollment_no);
    } catch {
      // Visual confirmation still works if clipboard API is unavailable
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Digital Student ID Card</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Cached offline on this device for campus gates, library checkout, and exam halls.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleCopyEnrollment}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {copiedId ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedId ? 'ID Copied!' : 'Copy ID'}
          </button>
          <button
            type="button"
            onClick={onOpenLookup}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Switch Enrollment ID
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print ID
          </button>
        </div>
      </div>

      {/* ID Card Surface */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="bg-indigo-950 text-white px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-300">Pacific State University Affiliate</p>
            <h3 className="mt-0.5 text-lg font-bold tracking-tight">{college.name}</h3>
          </div>
          <span className="font-mono text-xs text-indigo-200 tabular-nums">{college.college_code}</span>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            {!imgError && student.avatar_url ? (
              <img
                src={student.avatar_url}
                alt={`Portrait of ${student.full_name}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-24 w-24 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="h-24 w-24 rounded-xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-800 dark:text-indigo-200 text-2xl font-bold shrink-0">
                {student.full_name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}

            <div className="space-y-3 min-w-0">
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{student.full_name}</p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                  {student.department} · Semester {student.semester} · Batch {student.batch_year}
                </p>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Enrollment ID</dt>
                  <dd className="font-mono font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums">
                    {student.enrollment_no}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Verification</dt>
                  <dd className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Pre-loaded record matched
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                  <dd className="font-medium text-slate-800 dark:text-slate-200 truncate">{student.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
                  <dd className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">{student.phone}</dd>
                </div>
                {student.section && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Section</dt>
                    <dd className="font-medium text-slate-800 dark:text-slate-200">{student.section}</dd>
                  </div>
                )}
                {student.roll_number && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Roll Number</dt>
                    <dd className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">{student.roll_number}</dd>
                  </div>
                )}
                {student.blood_group && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Blood Group</dt>
                    <dd className="font-semibold text-rose-700 dark:text-rose-300">{student.blood_group}</dd>
                  </div>
                )}
                {student.guardian_phone && (
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Guardian Contact</dt>
                    <dd className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">{student.guardian_phone}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setQrZoomOpen(true)}
            aria-label="Expand QR code for gate scanning"
            className="group flex flex-col items-center justify-center p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 transition-colors shrink-0 self-center md:self-auto"
          >
            <QRCodeSVG value={student.qr_code_value} size={136} level="M" includeMargin={false} />
            <span className="mt-2 font-mono text-[11px] font-medium text-slate-700 tabular-nums">
              {student.enrollment_no}
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-indigo-700 group-hover:underline no-print">
              <Maximize2 className="h-3 w-3" />
              Tap to expand
            </span>
          </button>
        </div>
      </div>

      {qrZoomOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="id-qr-modal-title"
          onClick={() => setQrZoomOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white text-slate-900 p-7 text-center shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">Campus Gate Scan</p>
                <h3 id="id-qr-modal-title" className="text-lg font-bold text-slate-900">
                  {student.full_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrZoomOpen(false)}
                aria-label="Close QR scan view"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-auto inline-flex items-center justify-center p-4 rounded-2xl border border-slate-200 bg-white">
              <QRCodeSVG value={student.qr_code_value} size={232} level="H" includeMargin />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-base font-bold text-indigo-700 tabular-nums">{student.enrollment_no}</p>
              <p className="text-xs text-slate-600">
                {student.department} · Semester {student.semester} · {college.college_code}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQrZoomOpen(false)}
              className="w-full h-10 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              Done Scanning
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface StudentLookupModalProps {
  preloadedStudents: PreloadedStudent[];
  activeEnrollment: string;
  onClose: () => void;
  onVerifyStudent: (student: PreloadedStudent) => void;
}

export const StudentLookupModal: React.FC<StudentLookupModalProps> = ({
  preloadedStudents,
  activeEnrollment,
  onClose,
  onVerifyStudent,
}) => {
  const [enrollmentInput, setEnrollmentInput] = useState(activeEnrollment);
  const [passcode, setPasscode] = useState('');
  const [matched, setMatched] = useState<PreloadedStudent | null>(() =>
    lookupPreloadedStudent(preloadedStudents, activeEnrollment)
  );
  const [error, setError] = useState('');

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const found = lookupPreloadedStudent(preloadedStudents, enrollmentInput);
    if (!found) {
      setMatched(null);
      setError('No pre-loaded record found for that Enrollment ID. Try EN2026CS042 or EN2026EC019.');
      return;
    }
    setError('');
    setMatched(found);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-login-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="smart-login-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Smart Enrollment ID Sign-In
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Auto-fills your name, branch, semester, email, and phone from your college database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enrollment lookup"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="mt-4 flex gap-2">
          <div className="flex-1">
            <label htmlFor="lookup-enrollment" className="sr-only">
              Enrollment ID
            </label>
            <input
              id="lookup-enrollment"
              type="text"
              value={enrollmentInput}
              onChange={(e) => setEnrollmentInput(e.target.value)}
              placeholder="EN2026CS042"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-mono text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-sm font-medium whitespace-nowrap"
          >
            Verify ID
          </button>
        </form>

        <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Quick try:</span>
          {preloadedStudents.slice(0, 4).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setEnrollmentInput(s.enrollment_no);
                setMatched(s);
                setError('');
              }}
              className="font-mono text-indigo-700 dark:text-indigo-300 hover:underline"
            >
              {s.enrollment_no}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        {matched && (
          <div className="mt-4 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-200">
              <UserCheck className="h-4 w-4" />
              <span>Pre-loaded profile matched</span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Name</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{matched.full_name}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Branch</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{matched.department}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Semester</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">{matched.current_semester}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 truncate">{matched.email}</dd>
              </div>
            </dl>
            <div>
              <label htmlFor="lookup-otp" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                One-time passcode (optional for local preview)
              </label>
              <input
                id="lookup-otp"
                type="text"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="6-digit OTP"
                className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              onClick={() => onVerifyStudent(matched)}
              className="w-full h-10 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Continue as {matched.full_name}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface TicketsViewProps {
  student: StudentProfile;
  events: CampusEvent[];
  registrations: EventRegistration[];
  onBrowseEvents: () => void;
}

export const MyTicketsView: React.FC<TicketsViewProps> = ({
  student,
  events,
  registrations,
  onBrowseEvents,
}) => {
  const [selectedCert, setSelectedCert] = useState<{ event: CampusEvent; reg: EventRegistration } | null>(null);
  const [zoomTicket, setZoomTicket] = useState<{ event: CampusEvent; reg: EventRegistration } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const myRegs = registrations.filter((r) => r.enrollment_no === student.enrollment_no);

  useEffect(() => {
    if (!zoomTicket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomTicket(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomTicket]);

  const handleCopyPass = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Visual feedback confirms tap
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((cur) => (cur === code ? null : cur));
    }, 1800);
  };

  if (myRegs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
        <Ticket className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">No event tickets yet</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Register for an upcoming event to generate an instant offline-ready QR pass.
        </p>
        <button
          type="button"
          onClick={onBrowseEvents}
          className="mt-5 h-10 px-4 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800"
        >
          Browse events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">My Event Tickets & Certificates</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Tap any QR pass to enlarge for fast gate scanning. Certificates unlock automatically once checked in.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {myRegs.map((reg) => {
          const event = events.find((e) => e.id === reg.event_id);
          if (!event) return null;
          const isCopied = copiedCode === reg.ticket_qr_code;
          return (
            <article
              key={reg.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row gap-5"
            >
              <button
                type="button"
                onClick={() => setZoomTicket({ event, reg })}
                aria-label={`Expand QR pass for ${event.title}`}
                className="group flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 transition-colors shrink-0 self-start"
              >
                <QRCodeSVG value={reg.ticket_qr_code} size={112} level="M" />
                <span className="mt-2 font-mono text-[10px] font-semibold text-slate-700 tabular-nums">
                  {reg.ticket_qr_code}
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-indigo-700 group-hover:underline">
                  <Maximize2 className="h-2.5 w-2.5" />
                  Expand
                </span>
              </button>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {event.category} · {new Date(event.date_time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{event.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Venue: {event.venue}
                    {reg.team_name ? ` · Team: ${reg.team_name} (${reg.team_size})` : ''}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {reg.checked_in ? 'Checked in at venue' : 'Confirmed · Ready for scan'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyPass(reg.ticket_qr_code)}
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {isCopied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {isCopied ? 'Copied!' : 'Copy Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadEventIcs(event)}
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Calendar
                  </button>

                  {reg.certificate_issued || reg.checked_in ? (
                    <button
                      type="button"
                      onClick={() => setSelectedCert({ event, reg })}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium"
                    >
                      <Award className="h-3.5 w-3.5" />
                      Certificate
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      Certificate unlocks after check-in
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {zoomTicket && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-qr-modal-title"
          onClick={() => setZoomTicket(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white text-slate-900 p-7 text-center shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-left min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">Event Entry Pass</p>
                <h3 id="ticket-qr-modal-title" className="text-base font-bold text-slate-900 truncate">
                  {zoomTicket.event.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomTicket(null)}
                aria-label="Close ticket QR view"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-auto inline-flex items-center justify-center p-4 rounded-2xl border border-slate-200 bg-white">
              <QRCodeSVG value={zoomTicket.reg.ticket_qr_code} size={232} level="H" includeMargin />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-base font-bold text-indigo-700 tabular-nums">
                {zoomTicket.reg.ticket_qr_code}
              </p>
              <p className="text-xs text-slate-600">
                {student.full_name} · {zoomTicket.event.venue}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setZoomTicket(null)}
              className="w-full h-10 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              Done Scanning
            </button>
          </div>
        </div>
      )}

      {selectedCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-title"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8">
            <div className="border-2 border-indigo-900/20 dark:border-indigo-400/30 rounded-xl p-8 text-center space-y-4">
              <p className="text-xs font-semibold tracking-wider text-teal-700 dark:text-teal-300">
                CERTIFICATE OF PARTICIPATION
              </p>
              <h3 id="cert-title" className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {student.full_name}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                Enrollment <span className="font-mono">{student.enrollment_no}</span> · {student.department}, successfully participated in{' '}
                <strong>{selectedCert.event.title}</strong> hosted at {selectedCert.event.venue}.
              </p>
              <div className="pt-4 flex items-center justify-center gap-8 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>PASS: {selectedCert.reg.ticket_qr_code}</span>
                <span>VERIFIED: {new Date(selectedCert.event.date_time).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="h-9 px-4 rounded-lg bg-indigo-700 text-white text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
