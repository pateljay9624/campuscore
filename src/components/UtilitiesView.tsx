import React, { useMemo, useState } from 'react';
import { BarChart3, Bot, Calculator, CheckCircle2, Loader2, Search, Send, ShieldAlert, Users } from 'lucide-react';
import type {
  CampusClub,
  CampusEvent,
  FeedbackPoll,
  Grievance,
  Notice,
  PollVote,
  StudentProfile,
} from '../types/campus';
import { StudentStudyTools } from './StudentStudyTools';

interface UtilitiesViewProps {
  student: StudentProfile;
  notices: Notice[];
  events: CampusEvent[];
  polls: FeedbackPoll[];
  pollVotes: PollVote[];
  grievances: Grievance[];
  clubs: CampusClub[];
  onVotePoll: (pollId: string, option: string) => void;
  onSubmitGrievance: (category: Grievance['category'], message: string, isAnonymous: boolean) => void;
  onToggleClub: (clubId: string) => void;
}

type UtilityTab = 'study' | 'faq' | 'polls' | 'grievance' | 'clubs';

export const UtilitiesView: React.FC<UtilitiesViewProps> = ({
  student,
  notices,
  events,
  polls,
  pollVotes,
  grievances,
  clubs,
  onVotePoll,
  onSubmitGrievance,
  onToggleClub,
}) => {
  const [activeTab, setActiveTab] = useState<UtilityTab>('study');

  // Helpdesk state
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: `Hi ${student.full_name.split(' ')[0]}. Ask me about exam timetables, event deadlines, venues, or how to download your Digital ID and tickets.`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  // Grievance form state
  const [grvCategory, setGrvCategory] = useState<Grievance['category']>('Infrastructure');
  const [grvMessage, setGrvMessage] = useState('');
  const [grvAnonymous, setGrvAnonymous] = useState(true);
  const [grvNotice, setGrvNotice] = useState('');
  const [grvSearch, setGrvSearch] = useState('');

  const filteredGrievances = useMemo(() => {
    const q = grvSearch.trim().toLowerCase();
    if (!q) return grievances;
    return grievances.filter(
      (g) =>
        g.message.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.status.toLowerCase().includes(q) ||
        g.student_label.toLowerCase().includes(q)
    );
  }, [grievances, grvSearch]);

  const sendBotQuestion = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || chatLoading) return;
    setChatError('');
    setChatInput('');
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setChatLoading(true);

    const campusContext = [
      `Student: ${student.full_name} (${student.enrollment_no}), ${student.department}, Sem ${student.semester}.`,
      'Notices:',
      ...notices.slice(0, 6).map((n) => `- [${n.priority}/${n.sender_role}] ${n.title}: ${n.content}`),
      'Upcoming Events:',
      ...events.slice(0, 6).map((ev) => `- ${ev.title} (${ev.category}) on ${ev.date_time.slice(0, 10)} at ${ev.venue}. Deadline: ${ev.registration_deadline.slice(0, 10)}.`),
    ].join('\n');

    try {
      const resp = await fetch('/api/campus-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          campusContext,
          history: messages.slice(-6),
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setChatError(data.error || 'Could not reach the campus helpdesk.');
        return;
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply! }]);
    } catch {
      setChatError('Network error while contacting the helpdesk. Please try again when online.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleAskBot = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendBotQuestion(chatInput);
  };

  const handleGrievanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (grvMessage.trim().length < 10) {
      setGrvNotice('Please describe your suggestion or concern in at least 10 characters.');
      return;
    }
    onSubmitGrievance(grvCategory, grvMessage.trim(), grvAnonymous);
    setGrvMessage('');
    setGrvNotice('Submitted to the Student Affairs desk. Thank you for speaking up.');
  };

  const quickPrompts = [
    'When are exams?',
    'Upcoming events',
    'How to get my ID?',
    'Show urgent notices',
  ];

  const getStatusPillClass = (status: Grievance['status']) => {
    if (status === 'Resolved') {
      return 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800';
    }
    if (status === 'In Review') {
      return 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    }
    return 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
  };

  const tabs: Array<{ id: UtilityTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'study', label: 'Study Tools', icon: Calculator },
    { id: 'faq', label: 'AI FAQ Helpdesk', icon: Bot },
    { id: 'polls', label: 'Live Polls', icon: BarChart3 },
    { id: 'grievance', label: 'Grievance Box', icon: ShieldAlert },
    { id: 'clubs', label: 'Clubs & Societies', icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Student Toolkit & Utilities</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track attendance, calculate SGPA, manage tasks, ask campus FAQs, vote on polls, and join societies.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Student utilities"
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                active
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'study' && <StudentStudyTools studentId={student.id} />}

      {activeTab === 'faq' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[540px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Checking campus notices and schedules…</span>
                </div>
              </div>
            )}
          </div>

          {chatError && (
            <p role="alert" className="px-5 py-2 text-xs text-rose-700 dark:text-rose-300 border-t border-slate-100 dark:border-slate-800">
              {chatError}
            </p>
          )}

          {/* Quick-Ask Prompt Chips */}
          <div className="px-4 pt-3 pb-1 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={chatLoading}
                onClick={() => void sendBotQuestion(prompt)}
                className="h-7 px-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleAskBot}
            className="px-4 pb-4 pt-2 flex gap-2"
          >
            <label htmlFor="faq-input" className="sr-only">
              Ask a campus question
            </label>
            <input
              id="faq-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="When do Spring 2027 exams begin? Where is InnovateX held?"
              className="flex-1 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send question"
              className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Ask</span>
            </button>
          </form>
        </div>
      )}

      {activeTab === 'polls' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {polls.map((poll) => {
            const votes = pollVotes.filter((v) => v.poll_id === poll.id);
            const myVote = votes.find((v) => v.student_id === student.id);
            const total = votes.length;

            return (
              <div
                key={poll.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {total} vote{total === 1 ? '' : 's'} · Closes {new Date(poll.expires_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{poll.question}</h3>
                </div>
                <div className="space-y-2.5">
                  {poll.options.map((opt) => {
                    const count = votes.filter((v) => v.selected_option === opt).length;
                    const pct = total === 0 ? 0 : Math.round((count / total) * 100);
                    const picked = myVote?.selected_option === opt;

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onVotePoll(poll.id, opt)}
                        className={`w-full text-left rounded-xl border p-3 transition-colors ${
                          picked
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-xs font-medium text-slate-900 dark:text-slate-100">
                          <span className="flex items-center gap-1.5">
                            {picked && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-300" />}
                            {opt}
                          </span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {pct}% ({count})
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              picked ? 'bg-indigo-600' : 'bg-teal-600/80'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'grievance' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6">
          <form
            onSubmit={handleGrievanceSubmit}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Submit Suggestion or Grievance
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Choose anonymous submission to omit your student ID from the record entirely.
              </p>
            </div>
            <div>
              <label htmlFor="grv-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="grv-cat"
                value={grvCategory}
                onChange={(e) => setGrvCategory(e.target.value as Grievance['category'])}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="Infrastructure">Infrastructure</option>
                <option value="Academics">Academics</option>
                <option value="Hostel & Dining">Hostel & Dining</option>
                <option value="Events">Events</option>
                <option value="Safety">Safety</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label htmlFor="grv-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Message
              </label>
              <textarea
                id="grv-msg"
                rows={4}
                value={grvMessage}
                onChange={(e) => setGrvMessage(e.target.value)}
                placeholder="Share clear details so the college office can take action…"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={grvAnonymous}
                onChange={(e) => setGrvAnonymous(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-700"
              />
              <span>Submit anonymously</span>
            </label>
            {grvNotice && (
              <p role="status" className="text-xs text-teal-700 dark:text-teal-300">
                {grvNotice}
              </p>
            )}
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800"
            >
              Submit Feedback
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Recent Submissions</h3>
              <div className="relative w-full sm:w-52">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <label htmlFor="grv-search" className="sr-only">
                  Search submissions
                </label>
                <input
                  id="grv-search"
                  type="search"
                  value={grvSearch}
                  onChange={(e) => setGrvSearch(e.target.value)}
                  placeholder="Filter status or topic…"
                  className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-2.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {filteredGrievances.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No submissions match your search.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredGrievances.map((g) => (
                  <div key={g.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {g.category} · {g.student_label}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium ${getStatusPillClass(
                          g.status
                        )}`}
                      >
                        {g.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{g.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'clubs' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {clubs.map((club) => (
            <article
              key={club.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {club.category} · {club.member_count} members
                </p>
                <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{club.name}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{club.summary}</p>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Lead: {club.lead_name}
                  <br />
                  Next: {club.next_meeting}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleClub(club.id)}
                className={`h-9 w-full rounded-lg text-xs font-medium transition-colors ${
                  club.joined
                    ? 'border border-teal-600 text-teal-800 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/40'
                    : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800'
                }`}
              >
                {club.joined ? 'Joined Society' : 'Join Society'}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
