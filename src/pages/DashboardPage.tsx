import React from 'react';
import { ArrowRight, BookOpen, PenTool, Timer } from 'lucide-react';
import { KEYBOARD_LAYOUTS, LANGUAGES } from '../keyboard-layouts/languages';
import {
  DashboardSummary,
  NavSection,
  UserProfile,
} from '../shared/types';

interface DashboardPageProps {
  user: UserProfile;
  summary: DashboardSummary;
  onNavigate: (section: NavSection) => void;
}

function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return hrs > 0 ? `${hrs}h ${remMins}m` : `${mins}m`;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  summary,
  onNavigate,
}) => {
  const lang = LANGUAGES[user.preferredLanguage];
  const layout = KEYBOARD_LAYOUTS[user.preferredLayout];
  const maxWords = Math.max(20, ...summary.dailyActivity.map((d) => d.words));

  return (
    <div className="space-y-6">
      {/* Welcome Hero Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {user.username}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <span>
              Language: <strong className="text-slate-900 dark:text-slate-100">{lang.name} ({lang.nativeName})</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Layout: <strong className="text-slate-900 dark:text-slate-100">{layout.name}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">
              Level: <strong className="text-slate-900 dark:text-slate-100">{user.currentLevel}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('lessons')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Continue Learning
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenTool className="w-4 h-4" />
            Quick Practice
          </button>
        </div>
      </section>

      {/* Primary KPI Grid (All derived directly from SQLite) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current Speed
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.averageWpm} <span className="text-sm font-normal text-slate-500">WPM</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Best: {summary.bestWpm} WPM
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Accuracy
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {summary.averageAccuracy}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across recorded sessions
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed Lessons
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.completedLessonsCount}
            <span className="text-sm font-normal text-slate-500">
              /{summary.totalLessonsCount}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Multilingual curriculum
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Words Typed
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.totalWordsTyped.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Lessons, tests & games
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Practice Time
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatDuration(summary.totalPracticeTimeSec)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Stored offline locally
          </div>
        </div>
      </section>

      {/* Weekly Progress Chart & Recent Test Results */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weekly Practice Activity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily words typed and average WPM over the last 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Full Progress Report
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {summary.dailyActivity.map((day) => {
              const barPct = day.words > 0 ? Math.max(10, Math.round((day.words / maxWords) * 100)) : 4;
              const label = day.date.slice(5);
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {day.words > 0 ? `${day.avgWpm}` : '0'}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        day.words > 0
                          ? 'bg-sky-600 dark:bg-sky-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                      style={{ height: `${barPct}%` }}
                      title={`${day.date}: ${day.words} words, ${day.minutes}m, ${day.avgWpm} WPM`}
                    />
                  </div>
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent Speed Tests
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest completed timed evaluations
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('test')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5" />
              New Test
            </button>
          </div>

          {summary.recentTests.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No typing tests completed yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                Take a 1-minute or custom speed test to record your real baseline WPM and accuracy.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('test')}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 cursor-pointer"
              >
                Start First Speed Test
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.recentTests.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {LANGUAGES[t.languageId]?.name} · {Math.round(t.durationSec / 60) || 1}m
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(t.createdAt).toLocaleDateString()} · {t.layoutId}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {t.netWpm} WPM
                    </div>
                    <div className="text-xs text-emerald-600 dark:text-emerald-400">
                      {t.accuracy}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
