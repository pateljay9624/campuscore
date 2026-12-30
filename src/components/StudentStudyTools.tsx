import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Circle,
  ListTodo,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { computeAttendanceStats, computeSgpa } from '../utils/campusLogic';

interface AttendanceSubject {
  id: string;
  name: string;
  attended: number;
  total: number;
}

interface GpaCourseRow {
  id: string;
  name: string;
  credits: number;
  gradePoint: number;
}

interface StudyTask {
  id: string;
  title: string;
  dueDate: string;
  priority: 'high' | 'normal';
  done: boolean;
}

interface StudentStudyToolsProps {
  studentId: string;
}

const GRADE_OPTIONS = [
  { label: 'O (10)', value: 10 },
  { label: 'A+ (9)', value: 9 },
  { label: 'A (8)', value: 8 },
  { label: 'B+ (7)', value: 7 },
  { label: 'B (6)', value: 6 },
  { label: 'C (5)', value: 5 },
  { label: 'P (4)', value: 4 },
  { label: 'F (0)', value: 0 },
];

const DEFAULT_SUBJECTS: AttendanceSubject[] = [
  { id: 'att-1', name: 'Data Structures', attended: 19, total: 22 },
  { id: 'att-2', name: 'Operating Systems', attended: 14, total: 19 },
  { id: 'att-3', name: 'Computer Networks', attended: 16, total: 18 },
];

const DEFAULT_COURSES: GpaCourseRow[] = [
  { id: 'gp-1', name: 'Data Structures', credits: 4, gradePoint: 9 },
  { id: 'gp-2', name: 'Operating Systems', credits: 4, gradePoint: 8 },
  { id: 'gp-3', name: 'DBMS Lab', credits: 2, gradePoint: 10 },
  { id: 'gp-4', name: 'Linear Algebra', credits: 3, gradePoint: 8 },
];

const DEFAULT_TASKS: StudyTask[] = [
  { id: 'tk-1', title: 'Submit OS Lab Assignment 4', dueDate: '2027-01-08', priority: 'high', done: false },
  { id: 'tk-2', title: 'Revise Graph Algorithms notes', dueDate: '2027-01-12', priority: 'normal', done: false },
];

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export const StudentStudyTools: React.FC<StudentStudyToolsProps> = ({ studentId }) => {
  const storagePrefix = `cc_study_${studentId}`;

  // Tool 1: Attendance Tracker
  const [targetPct, setTargetPct] = useState(75);
  const [subjects, setSubjects] = useState<AttendanceSubject[]>(() =>
    safeLoad(`${storagePrefix}_att`, DEFAULT_SUBJECTS)
  );
  const [newSubjName, setNewSubjName] = useState('');

  // Tool 2: GPA Calculator
  const [courses, setCourses] = useState<GpaCourseRow[]>(() =>
    safeLoad(`${storagePrefix}_gpa`, DEFAULT_COURSES)
  );
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCredits, setNewCourseCredits] = useState(3);
  const [newCourseGrade, setNewCourseGrade] = useState(9);

  // Tool 3: Study & Assignment Checklist
  const [tasks, setTasks] = useState<StudyTask[]>(() =>
    safeLoad(`${storagePrefix}_tasks`, DEFAULT_TASKS)
  );
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'normal'>('normal');

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_att`, JSON.stringify(subjects));
    } catch {
      // ignore quota errors
    }
  }, [storagePrefix, subjects]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_gpa`, JSON.stringify(courses));
    } catch {
      // ignore quota errors
    }
  }, [storagePrefix, courses]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_tasks`, JSON.stringify(tasks));
    } catch {
      // ignore quota errors
    }
  }, [storagePrefix, tasks]);

  const overallAtt = useMemo(() => {
    const attended = subjects.reduce((s, x) => s + x.attended, 0);
    const total = subjects.reduce((s, x) => s + x.total, 0);
    return computeAttendanceStats(attended, total, targetPct);
  }, [subjects, targetPct]);

  const gpaResult = useMemo(() => computeSgpa(courses), [courses]);
  const pendingCount = useMemo(() => tasks.filter((t) => !t.done).length, [tasks]);

  const addSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSubjName.trim();
    if (!name) return;
    setSubjects((prev) => [{ id: `att-${Date.now()}`, name, attended: 0, total: 0 }, ...prev]);
    setNewSubjName('');
  };

  const markClass = (id: string, attendedDelta: number, totalDelta: number) => {
    setSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextTotal = Math.max(0, s.total + totalDelta);
        const nextAttended = Math.min(nextTotal, Math.max(0, s.attended + attendedDelta));
        return { ...s, attended: nextAttended, total: nextTotal };
      })
    );
  };

  const addCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCourseName.trim();
    if (!name) return;
    setCourses((prev) => [
      ...prev,
      { id: `gp-${Date.now()}`, name, credits: newCourseCredits, gradePoint: newCourseGrade },
    ]);
    setNewCourseName('');
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    setTasks((prev) => [
      {
        id: `tk-${Date.now()}`,
        title,
        dueDate: newTaskDue,
        priority: newTaskPriority,
        done: false,
      },
      ...prev,
    ]);
    setNewTaskTitle('');
    setNewTaskDue('');
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Quick Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Attendance</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {overallAtt.percentage}%
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Estimated SGPA</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {gpaResult.sgpa.toFixed(2)} <span className="text-xs font-normal text-slate-400">/ 10</span>
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
            <ListTodo className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pending Tasks</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {pendingCount}
            </p>
          </div>
        </div>
      </div>

      {/* Attendance Tracker */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              One-Tap Attendance Tracker
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tap Attended or Missed after class — saved automatically on your device.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Goal:</span>
            {[75, 80, 85].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setTargetPct(pct)}
                className={`h-8 px-2.5 rounded-lg font-mono font-semibold transition-colors ${
                  targetPct === pct
                    ? 'bg-teal-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={addSubject} className="flex gap-2">
          <label htmlFor="att-new-subj" className="sr-only">
            Add subject name
          </label>
          <input
            id="att-new-subj"
            type="text"
            value={newSubjName}
            onChange={(e) => setNewSubjName(e.target.value)}
            placeholder="Add subject (e.g. Discrete Math)"
            className="flex-1 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={!newSubjName.trim()}
            className="h-10 px-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 btn-press"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {subjects.map((subj) => {
            const st = computeAttendanceStats(subj.attended, subj.total, targetPct);
            const barColor =
              st.status === 'safe'
                ? 'bg-teal-600'
                : st.status === 'borderline'
                ? 'bg-amber-500'
                : 'bg-rose-500';
            return (
              <div key={subj.id} className="py-4 first:pt-2 last:pb-0 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {subj.name}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        st.status === 'short'
                          ? 'text-rose-600 dark:text-rose-400 font-medium'
                          : st.status === 'borderline'
                          ? 'text-amber-600 dark:text-amber-400 font-medium'
                          : 'text-teal-700 dark:text-teal-300'
                      }`}
                    >
                      {st.guidance}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {st.percentage}%
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      ({subj.attended}/{subj.total})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubjects((prev) => prev.filter((x) => x.id !== subj.id))}
                      aria-label={`Remove ${subj.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.min(100, st.percentage)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => markClass(subj.id, 1, 1)}
                    className="h-8 px-3 inline-flex items-center gap-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-medium hover:bg-teal-100 dark:hover:bg-teal-900/60 btn-press"
                  >
                    <Plus className="h-3 w-3" />
                    Attended
                  </button>
                  <button
                    type="button"
                    onClick={() => markClass(subj.id, 0, 1)}
                    className="h-8 px-3 inline-flex items-center gap-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-xs font-medium hover:bg-rose-100 dark:hover:bg-rose-900/50 btn-press"
                  >
                    <Minus className="h-3 w-3" />
                    Missed
                  </button>
                  {subj.total > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSubjects((prev) =>
                          prev.map((x) => (x.id === subj.id ? { ...x, attended: 0, total: 0 } : x))
                        )
                      }
                      className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Easy SGPA Calculator */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Quick SGPA Calculator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {gpaResult.totalCredits} credits · Approx. {gpaResult.percentageEst}%
              </p>
            </div>
            <span className="font-mono text-2xl font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
              {gpaResult.sgpa.toFixed(2)}
            </span>
          </div>

          <form onSubmit={addCourse} className="grid grid-cols-[1fr_auto_auto_auto] gap-2">
            <label htmlFor="gpa-name" className="sr-only">
              Course name
            </label>
            <input
              id="gpa-name"
              type="text"
              value={newCourseName}
              onChange={(e) => setNewCourseName(e.target.value)}
              placeholder="Course name"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100 min-w-0"
            />
            <select
              aria-label="Course credits"
              value={newCourseCredits}
              onChange={(e) => setNewCourseCredits(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs font-mono"
            >
              {[1, 2, 3, 4, 5, 6].map((c) => (
                <option key={c} value={c}>
                  {c} cr
                </option>
              ))}
            </select>
            <select
              aria-label="Expected grade"
              value={newCourseGrade}
              onChange={(e) => setNewCourseGrade(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs font-mono"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newCourseName.trim()}
              aria-label="Add course"
              className="h-9 px-3 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800 disabled:opacity-50 btn-press"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {courses.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {c.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-slate-500">{c.credits} cr</span>
                  <select
                    aria-label={`Grade for ${c.name}`}
                    value={c.gradePoint}
                    onChange={(e) =>
                      setCourses((prev) =>
                        prev.map((row) =>
                          row.id === c.id ? { ...row, gradePoint: Number(e.target.value) } : row
                        )
                      )
                    }
                    className="h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 font-mono text-[11px]"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCourses((prev) => prev.filter((x) => x.id !== c.id))}
                    aria-label={`Remove ${c.name}`}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Study & Assignment Checklist */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Assignments & Exam Checklist
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {pendingCount} pending · Stored privately on your device.
              </p>
            </div>
            {tasks.some((t) => t.done) && (
              <button
                type="button"
                onClick={() => setTasks((prev) => prev.filter((t) => !t.done))}
                className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
              >
                Clear done
              </button>
            )}
          </div>

          <form onSubmit={addTask} className="space-y-2">
            <div className="flex gap-2">
              <label htmlFor="task-title" className="sr-only">
                Assignment or task
              </label>
              <input
                id="task-title"
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add assignment, lab, or exam reminder…"
                className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!newTaskTitle.trim()}
                className="h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 btn-press"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                aria-label="Due date"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-700 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={() => setNewTaskPriority((p) => (p === 'high' ? 'normal' : 'high'))}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  newTaskPriority === 'high'
                    ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {newTaskPriority === 'high' ? 'High Priority' : 'Normal Priority'}
              </button>
            </div>
          </form>

          {tasks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
              All clear! Add an assignment or exam above to stay organized.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tasks.map((t) => (
                <div key={t.id} className="py-2.5 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                      )
                    }
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                  >
                    {t.done ? (
                      <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium leading-snug ${
                          t.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {t.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        {t.dueDate && <span className="font-mono tabular-nums">Due {t.dueDate}</span>}
                        {t.priority === 'high' && !t.done && (
                          <span className="font-semibold text-rose-600 dark:text-rose-400">
                            Urgent
                          </span>
                        )}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                    aria-label={`Delete task ${t.title}`}
                    className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
