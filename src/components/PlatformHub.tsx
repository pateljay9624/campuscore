import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  BUILD_COMMANDS,
  CROSS_PLATFORM_STRUCTURE,
  SUPABASE_SQL_SCHEMA,
} from '../data/schemaAndBuild';

export const PlatformHubView: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable in some sandbox frames
    }
  };

  const downloadSql = () => {
    const blob = new Blob([SUPABASE_SQL_SCHEMA], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campus_connect_pro_schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Database Schema & Cross-Platform Build Commands
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Package this single codebase for Android, iOS, Windows, macOS, Linux, and Web PWA — or deploy the complete 10-table PostgreSQL / Supabase SQL schema with RLS.
        </p>
      </div>

      {/* Build Commands Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Packaging Targets (All Operating Systems)
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {BUILD_COMMANDS.map((item) => (
            <div key={item.platform} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.platform}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Output: <span className="font-mono">{item.artifact}</span> · {item.notes}
                </p>
              </div>
              <div className="flex items-center gap-2 bg-slate-950 text-teal-200 rounded-lg px-3 py-2 font-mono text-[11px] overflow-x-auto max-w-full lg:max-w-[540px]">
                <code className="whitespace-nowrap">{item.command}</code>
                <button
                  type="button"
                  onClick={() => copyText(item.platform, item.command)}
                  aria-label={`Copy command for ${item.platform}`}
                  className="p-1 text-slate-400 hover:text-white shrink-0"
                >
                  {copiedId === item.platform ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Folder Structure & SQL Schema */}
      <div className="grid grid-cols-1 xl:grid-cols-[0.85fr_1.15fr] gap-6 items-start">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Project Structure</h3>
          </div>
          <pre className="p-5 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 overflow-x-auto">
            {CROSS_PLATFORM_STRUCTURE}
          </pre>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              PostgreSQL / Supabase SQL Schema (10 Tables + RLS)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText('sql', SUPABASE_SQL_SCHEMA)}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {copiedId === 'sql' ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedId === 'sql' ? 'Copied' : 'Copy SQL'}</span>
              </button>
              <button
                type="button"
                onClick={downloadSql}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 text-white text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .sql</span>
              </button>
            </div>
          </div>
          <pre className="p-5 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 max-h-[420px] overflow-auto">
            {SUPABASE_SQL_SCHEMA}
          </pre>
        </section>
      </div>
    </div>
  );
};
