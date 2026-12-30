import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Users, X } from 'lucide-react';
import type { CampusEvent, StudentProfile } from '../types/campus';
import { validateEventRegistration } from '../utils/campusLogic';

interface EventRegistrationModalProps {
  event: CampusEvent;
  student: StudentProfile;
  currentCount: number;
  alreadyRegistered: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    eventId: string;
    teamName?: string;
    teamSize: number;
    responses: Record<string, string | boolean>;
  }) => void;
}

export const EventRegistrationModal: React.FC<EventRegistrationModalProps> = ({
  event,
  student,
  currentCount,
  alreadyRegistered,
  onClose,
  onConfirm,
}) => {
  const initialResponses = useMemo(() => {
    const map: Record<string, string | boolean> = {};
    for (const f of event.custom_form_fields) {
      map[f.id] = f.type === 'checkbox' ? false : '';
    }
    return map;
  }, [event]);

  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState(1);
  const [responses, setResponses] = useState<Record<string, string | boolean>>(initialResponses);
  const [errors, setErrors] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateEventRegistration(event, responses, teamName, teamSize, currentCount);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    onConfirm({
      eventId: event.id,
      teamName: event.allow_team && teamSize > 1 ? teamName.trim() : undefined,
      teamSize: event.allow_team ? teamSize : 1,
      responses,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-sm md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-reg-title"
    >
      <div className="w-full md:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl md:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
              {event.category} · {event.department_tag}
            </p>
            <h2 id="event-reg-title" className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {event.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(event.date_time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Users className="h-3.5 w-3.5" />
                {currentCount}/{event.max_participants} registered
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration dialog"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {alreadyRegistered ? (
            <div className="rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-teal-900 dark:text-teal-100">You are already registered</p>
                <p className="mt-1 text-xs text-teal-800 dark:text-teal-300">
                  Your QR ticket is saved locally in My Tickets for offline venue check-in.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Auto-filled Read-Only Student Profile */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Verified Student Details (auto-filled)
                  </h3>
                  <span className="font-mono text-xs text-indigo-700 dark:text-indigo-300 tabular-nums">
                    {student.enrollment_no}
                  </span>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Full Name</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">{student.full_name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Department & Semester</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {student.department} · Sem {student.semester}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 truncate">{student.email}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">{student.phone}</dd>
                  </div>
                </dl>
              </div>

              {/* Team Registration */}
              {event.allow_team && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-team-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Team size (max {event.max_team_size})
                    </label>
                    <select
                      id="reg-team-size"
                      value={teamSize}
                      onChange={(e) => setTeamSize(Number(e.target.value))}
                      className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                    >
                      {Array.from({ length: event.max_team_size }, (_, i) => i + 1).map((size) => (
                        <option key={size} value={size}>
                          {size === 1 ? '1 (Individual)' : `${size} members`}
                        </option>
                      ))}
                    </select>
                  </div>
                  {teamSize > 1 && (
                    <div>
                      <label htmlFor="reg-team-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Team name *
                      </label>
                      <input
                        id="reg-team-name"
                        type="text"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder="e.g. ByteBuilders"
                        className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Custom Form Fields */}
              {event.custom_form_fields.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Event-specific questions
                  </h3>
                  {event.custom_form_fields.map((field) => {
                    const inputId = `custom-${field.id}`;
                    if (field.type === 'dropdown') {
                      return (
                        <div key={field.id}>
                          <label htmlFor={inputId} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            {field.label} {field.required ? '*' : ''}
                          </label>
                          <select
                            id={inputId}
                            value={String(responses[field.id] ?? '')}
                            onChange={(e) => setResponses((prev) => ({ ...prev, [field.id]: e.target.value }))}
                            className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                          >
                            <option value="">Select an option</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }
                    if (field.type === 'checkbox') {
                      return (
                        <label
                          key={field.id}
                          htmlFor={inputId}
                          className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={responses[field.id] === true}
                            onChange={(e) => setResponses((prev) => ({ ...prev, [field.id]: e.target.checked }))}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
                          />
                          <span>
                            {field.label} {field.required ? '*' : ''}
                          </span>
                        </label>
                      );
                    }
                    return (
                      <div key={field.id}>
                        <label htmlFor={inputId} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {field.label} {field.required ? '*' : ''}
                        </label>
                        <input
                          id={inputId}
                          type="text"
                          value={String(responses[field.id] ?? '')}
                          placeholder={field.placeholder ?? ''}
                          onChange={(e) => setResponses((prev) => ({ ...prev, [field.id]: e.target.value }))}
                          className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {errors.length > 0 && (
                <div role="alert" className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200 space-y-1">
                  {errors.map((err) => (
                    <p key={err}>{err}</p>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors"
                >
                  Confirm Registration & Get QR Ticket
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
