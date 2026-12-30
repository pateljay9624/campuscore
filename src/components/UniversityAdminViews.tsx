import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, Clock, Lock, Plus, Trash2, UserCheck } from 'lucide-react';
import type {
  CampusEvent,
  College,
  CollegeInfoCategory,
  CollegeInfoEntry,
  Notice,
  PreloadedStudent,
  University,
} from '../types/campus';
import {
  filterCollegeInfoForAdmin,
  formatDateTimeDMY,
  validateCollegeInfoInput,
} from '../utils/campusLogic';

const COLLEGE_INFO_CATEGORIES: CollegeInfoCategory[] = [
  'Profile',
  'Facilities',
  'Departments',
  'Accreditation',
  'Contacts',
  'Compliance',
  'General',
];

export const UniversityOverviewView: React.FC<{
  university: University;
  colleges: College[];
  students: PreloadedStudent[];
  events: CampusEvent[];
  notices: Notice[];
}> = ({ university, colleges, students, events, notices }) => {
  const approvedCount = colleges.filter((c) => c.is_approved).length;
  const uniNotices = notices.filter((n) => n.sender_role === 'university').length;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
          {university.university_code} · {university.state}
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{university.name}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Central administrative desk for broadcasting exam schedules, university-wide circulars, and affiliated college approvals.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Affiliated Colleges', value: colleges.length },
          { label: 'Approved Campuses', value: approvedCount },
          { label: 'University Circulars', value: uniNotices },
          { label: 'Active Events', value: events.length },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Campus Network Snapshot</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {colleges.map((col) => {
            const stuCount = students.filter((s) => s.college_id === col.id).length;
            return (
              <div key={col.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{col.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {col.college_code} · {col.address}
                  </p>
                </div>
                <p className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                  {stuCount} students ·{' '}
                  <span className={col.is_approved ? 'text-teal-700 dark:text-teal-300' : 'text-amber-700 dark:text-amber-400'}>
                    {col.is_approved ? 'Approved' : 'Pending review'}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AffiliatedCollegesView: React.FC<{
  colleges: College[];
  universityId: string;
  collegeInfoEntries: CollegeInfoEntry[];
  adminId: string;
  adminName: string;
  onToggleApprove: (collegeId: string) => void;
  onRegisterCollege: (college: College) => void;
  onAddCollegeInfo: (entry: CollegeInfoEntry) => void;
  onDeleteCollegeInfo: (entryId: string) => void;
}> = ({
  colleges,
  universityId,
  collegeInfoEntries,
  adminId,
  adminName,
  onToggleApprove,
  onRegisterCollege,
  onAddCollegeInfo,
  onDeleteCollegeInfo,
}) => {
  // Register College Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [approveImmediately, setApproveImmediately] = useState(true);
  const [status, setStatus] = useState('');

  // Admin-Only College Information Form State
  const [infoCollegeId, setInfoCollegeId] = useState(colleges[0]?.id ?? '');
  const [infoCategory, setInfoCategory] = useState<CollegeInfoCategory>('Profile');
  const [infoTitle, setInfoTitle] = useState('');
  const [infoContact, setInfoContact] = useState('');
  const [infoDetails, setInfoDetails] = useState('');
  const [infoError, setInfoError] = useState<string | null>(null);
  const [infoSuccess, setInfoSuccess] = useState<string | null>(null);

  // Admin Filter Controls for College Information Directory
  const [filterCollege, setFilterCollege] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<'all' | 'faculty' | 'admin'>('all');
  const [filterCategory, setFilterCategory] = useState<'All' | CollegeInfoCategory>('All');

  const activeInfoCollegeId = colleges.some((c) => c.id === infoCollegeId)
    ? infoCollegeId
    : colleges[0]?.id ?? '';

  const filteredEntries = useMemo(
    () =>
      filterCollegeInfoForAdmin(collegeInfoEntries, {
        collegeId: filterCollege,
        source: filterSource,
        category: filterCategory,
      }),
    [collegeInfoEntries, filterCollege, filterSource, filterCategory]
  );

  const facultySubmittedCount = useMemo(
    () => collegeInfoEntries.filter((e) => e.added_by_role === 'faculty').length,
    [collegeInfoEntries]
  );
  const adminAddedCount = useMemo(
    () => collegeInfoEntries.filter((e) => e.added_by_role === 'admin').length,
    [collegeInfoEntries]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim() || !adminEmail.trim()) {
      setStatus('Please fill in college name, code, and admin email.');
      return;
    }
    const newId = `col-${Date.now()}`;
    onRegisterCollege({
      id: newId,
      name: name.trim(),
      college_code: code.trim().toUpperCase(),
      university_id: universityId,
      address: address.trim() || 'Campus Address Pending',
      admin_email: adminEmail.trim(),
      is_approved: approveImmediately,
      created_at: new Date().toISOString(),
    });
    setInfoCollegeId(newId);
    setName('');
    setCode('');
    setAddress('');
    setAdminEmail('');
    setStatus(
      approveImmediately
        ? 'College added & approved — now ready for College Information and Student Login.'
        : 'College registered and queued for approval.'
    );
  };

  const handleAddInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setInfoError(null);
    setInfoSuccess(null);

    const check = validateCollegeInfoInput({
      college_id: activeInfoCollegeId,
      title: infoTitle,
      category: infoCategory,
      details: infoDetails,
    });
    if (!check.ok) {
      setInfoError(check.errors.join(' '));
      return;
    }

    const nowIso = new Date().toISOString();
    onAddCollegeInfo({
      id: `cinfo-${Date.now()}`,
      college_id: activeInfoCollegeId,
      title: infoTitle.trim(),
      category: infoCategory,
      details: infoDetails.trim(),
      contact_or_location: infoContact.trim() || undefined,
      added_by_id: adminId,
      added_by_name: adminName,
      added_by_role: 'admin',
      created_at: nowIso,
    });

    setInfoTitle('');
    setInfoContact('');
    setInfoDetails('');
    setInfoSuccess(`Saved privately for Admin on ${formatDateTimeDMY(nowIso)}.`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Affiliated Colleges Registry</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Register colleges, then add or inspect private college information. Only Admin can view college information submitted by faculty.
        </p>
      </div>

      {/* SECTION 1: REGISTERED COLLEGES + REGISTER NEW COLLEGE */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {colleges.map((col) => {
            const infoCount = collegeInfoEntries.filter((e) => e.college_id === col.id).length;
            return (
              <div key={col.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    <Building2 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{col.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {col.college_code} · {col.admin_email}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{col.address}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                        Registered: {formatDateTimeDMY(col.created_at)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setInfoCollegeId(col.id);
                          setFilterCollege(col.id);
                        }}
                        className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                      >
                        {infoCount} info {infoCount === 1 ? 'record' : 'records'} · Add info
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleApprove(col.id)}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                    col.is_approved
                      ? 'bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800'
                      : 'bg-indigo-700 text-white hover:bg-indigo-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {col.is_approved ? 'Approved' : 'Approve College'}
                </button>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-700 dark:text-indigo-300" />
            Register New College
          </h3>
          <div>
            <label htmlFor="col-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              College Name *
            </label>
            <input
              id="col-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
            />
          </div>
          <div>
            <label htmlFor="col-code" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              College Code *
            </label>
            <input
              id="col-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. BHI-140"
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="col-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Admin Email *
            </label>
            <input
              id="col-email"
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="dean@college.edu"
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
            />
          </div>
          <div>
            <label htmlFor="col-addr" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Campus Address
            </label>
            <input
              id="col-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={approveImmediately}
              onChange={(e) => setApproveImmediately(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-700"
            />
            <span>Approve immediately for Student Login</span>
          </label>
          {status && <p role="status" className="text-xs text-teal-700 dark:text-teal-300">{status}</p>}
          <button
            type="submit"
            className="w-full h-9 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium btn-press"
          >
            Register College
          </button>
        </form>
      </div>

      {/* SECTION 2: ADMIN-ONLY COLLEGE INFORMATION (ADD + PRIVATE DIRECTORY) */}
      <section className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <Lock className="h-3.5 w-3.5" />
              <span>Admin-Only Private Directory</span>
            </div>
            <h3 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
              College Information & Faculty Submissions
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Add information after college registration and review every record submitted by faculty with exact Date / Month / Year & Time. Hidden from Students and Faculty.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
            <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-700 dark:text-slate-200">
              Total: {collegeInfoEntries.length}
            </span>
            <span className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3 py-1.5 text-teal-800 dark:text-teal-300">
              Faculty: {facultySubmittedCount}
            </span>
            <span className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 text-indigo-800 dark:text-indigo-300">
              Admin: {adminAddedCount}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[0.82fr_1.18fr] gap-6 items-start">
          {/* Add College Information Form */}
          <form
            onSubmit={handleAddInfo}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
          >
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Plus className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Add College Information
            </h4>

            <div>
              <label htmlFor="info-college" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Registered College *
              </label>
              <select
                id="info-college"
                value={activeInfoCollegeId}
                onChange={(e) => setInfoCollegeId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.college_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="info-category" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Category
                </label>
                <select
                  id="info-category"
                  value={infoCategory}
                  onChange={(e) => setInfoCategory(e.target.value as CollegeInfoCategory)}
                  className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
                >
                  {COLLEGE_INFO_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="info-contact" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Contact / Office (optional)
                </label>
                <input
                  id="info-contact"
                  type="text"
                  value={infoContact}
                  onChange={(e) => setInfoContact(e.target.value)}
                  placeholder="Block A / Ext 210"
                  className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="info-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Information Title *
              </label>
              <input
                id="info-title"
                type="text"
                value={infoTitle}
                onChange={(e) => setInfoTitle(e.target.value)}
                placeholder="e.g. Lab Capacity & Accreditation Record"
                className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs"
              />
            </div>

            <div>
              <label htmlFor="info-details" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Details *
              </label>
              <textarea
                id="info-details"
                rows={4}
                value={infoDetails}
                onChange={(e) => setInfoDetails(e.target.value)}
                placeholder="Add official college information, facilities, department contacts, or compliance notes…"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-xs resize-y"
              />
            </div>

            {infoError && (
              <p role="alert" className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {infoError}
              </p>
            )}
            {infoSuccess && (
              <p role="status" className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3 py-2 text-xs text-teal-800 dark:text-teal-300">
                {infoSuccess}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold btn-press"
            >
              Save College Information
            </button>
          </form>

          {/* Admin-Only Filtered Log */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by college"
                value={filterCollege}
                onChange={(e) => setFilterCollege(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
              >
                <option value="all">All Colleges</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.college_code} · {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by source"
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value as 'all' | 'faculty' | 'admin')}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
              >
                <option value="all">All Sources (Admin & Faculty)</option>
                <option value="faculty">Added by Faculty Only</option>
                <option value="admin">Added by Admin Only</option>
              </select>
              <select
                aria-label="Filter by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as 'All' | CollegeInfoCategory)}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
              >
                <option value="All">All Categories</option>
                {COLLEGE_INFO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
              {filteredEntries.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No private college information entries match the current filter yet.
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const col = colleges.find((c) => c.id === entry.college_id);
                  const isFaculty = entry.added_by_role === 'faculty';
                  return (
                    <article key={entry.id} className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                                isFaculty
                                  ? 'bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800'
                                  : 'bg-indigo-50 text-indigo-800 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
                              }`}
                            >
                              {isFaculty ? <UserCheck className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                              {isFaculty ? 'Added by Faculty' : 'Added by Admin'}
                            </span>
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              {entry.category}
                            </span>
                            {col && (
                              <span className="font-mono text-slate-500 dark:text-slate-400">
                                {col.college_code} · {col.name}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {entry.title}
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteCollegeInfo(entry.id)}
                          aria-label={`Delete ${entry.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {entry.details}
                      </p>

                      {entry.contact_or_location && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Contact / Location: <span className="font-medium text-slate-700 dark:text-slate-200">{entry.contact_or_location}</span>
                        </p>
                      )}

                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          Added by{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {entry.added_by_name}
                            {entry.added_by_code ? ` (${entry.added_by_code})` : ''}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          <Clock className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                          {formatDateTimeDMY(entry.created_at)}
                        </span>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

