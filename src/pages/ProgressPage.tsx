import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { LESSONS } from '../lesson-engine/lessons';
import {
  Achievement,
  GameScore,
  LanguageId,
  LessonProgress,
  PracticeSession,
  TypingErrorRecord,
  TypingTestResult,
  UserProfile,
} from '../shared/types';
import { exportProgressCsv, exportProgressPdf } from '../utils/exportUtils';

interface ProgressPageProps {
  user: UserProfile;
  sessions: PracticeSession[];
  tests: TypingTestResult[];
  lessonProgress: LessonProgress[];
  gameScores: GameScore[];
  achievements: Achievement[];
  typingErrors: TypingErrorRecord[];
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  user,
  sessions,
  tests,
  lessonProgress,
  gameScores,
  achievements,
  typingErrors,
}) => {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const chartPoints = useMemo(() => {
    const days = timeframe === 'daily' ? 1 : timeframe === 'weekly' ? 7 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    const recent = sessions
      .filter((s) => s.createdAt.slice(0, 10) >= cutoffIso)
      .slice()
      .reverse();
    return recent;
  }, [sessions, timeframe]);

  const languageBreakdown = useMemo(() => {
    return (Object.keys(LANGUAGES) as LanguageId[]).map((langId) => {
      const langLessons = LESSONS.filter((l) => l.languageId === langId);
      const completed = lessonProgress.filter(
        (p) => p.completed && langLessons.some((l) => l.id === p.lessonId)
      ).length;
      const langSessions = sessions.filter((s) => s.languageId === langId);
      const avgWpm =
        langSessions.length > 0
          ? Math.round(langSessions.reduce((sum, s) => sum + s.wpm, 0) / langSessions.length)
          : 0;
      const avgAcc =
        langSessions.length > 0
          ? Math.round(
              (langSessions.reduce((sum, s) => sum + s.accuracy, 0) / langSessions.length) * 10
            ) / 10
          : 0;
      return {
        lang: LANGUAGES[langId],
        completed,
        total: langLessons.length,
        avgWpm,
        avgAcc,
        sessionsCount: langSessions.length,
      };
    });
  }, [lessonProgress, sessions]);

  const personalBests = useMemo(() => {
    const bestWpm = Math.max(0, ...sessions.map((s) => s.wpm), ...tests.map((t) => t.netWpm));
    const bestAccuracy = Math.max(
      0,
      ...sessions.map((s) => s.accuracy),
      ...tests.map((t) => t.accuracy)
    );
    const bestGame = Math.max(0, ...gameScores.map((g) => g.score));
    return { bestWpm, bestAccuracy, bestGame };
  }, [sessions, tests, gameScores]);

  const maxWpmChart = Math.max(40, ...chartPoints.map((p) => p.wpm));

  return (
    <div className="space-y-5">
      {/* Top Toolbar with Timeframe + Export Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                timeframe === tf
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportProgressCsv({ user, sessions, tests })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportProgressPdf({ user, sessions, tests, lessonProgress, gameScores })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Personal Bests */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
            Personal Best Speed
          </div>
          <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
            {personalBests.bestWpm} WPM
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
            Best Accuracy
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {personalBests.bestAccuracy}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
            Highest Game Score
          </div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {personalBests.bestGame}
          </div>
        </div>
      </div>

      {/* WPM & Accuracy History Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Speed &amp; Accuracy Trend ({timeframe})
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Each point reflects a completed lesson, practice session, test, or game recorded in SQLite.
        </p>

        {chartPoints.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No sessions recorded in this timeframe yet.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 700 180" className="w-full min-w-[480px] h-48">
              <line x1="36" y1="20" x2="36" y2="150" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
              <line x1="36" y1="150" x2="680" y2="150" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
              <polyline
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.5"
                points={chartPoints
                  .map((p, idx) => {
                    const x =
                      chartPoints.length === 1
                        ? 350
                        : 46 + (idx / (chartPoints.length - 1)) * 620;
                    const y = 145 - (p.wpm / maxWpmChart) * 115;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {chartPoints.map((p, idx) => {
                const x =
                  chartPoints.length === 1
                    ? 350
                    : 46 + (idx / (chartPoints.length - 1)) * 620;
                const y = 145 - (p.wpm / maxWpmChart) * 115;
                return (
                  <g key={p.id}>
                    <circle cx={x} cy={y} r="4" fill="#0284c7" />
                    <text
                      x={x}
                      y={y - 8}
                      textAnchor="middle"
                      className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono"
                    >
                      {p.wpm}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Language-Wise Breakdown & Error Hotspots */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Language-Wise Progress
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {languageBreakdown.map((item) => {
              const pct = Math.round((item.completed / Math.max(1, item.total)) * 100);
              return (
                <div key={item.lang.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {item.lang.name} ({item.lang.nativeName})
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {item.completed}/{item.total} lessons · {item.avgWpm} WPM · {item.avgAcc}% acc
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-sky-600" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Frequent Key Errors
            </h3>
            {typingErrors.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No frequent error patterns logged yet.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {typingErrors.slice(0, 9).map((err) => (
                  <div
                    key={err.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-center"
                  >
                    <div className="text-base font-bold text-rose-600 dark:text-rose-400">
                      {err.expectedChar === ' ' ? 'Space' : err.expectedChar}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {err.count} misses
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Unlocked Achievements ({achievements.length})
            </h3>
            {achievements.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete lessons or tests to unlock local milestone badges.
              </p>
            ) : (
              <div className="space-y-1.5">
                {achievements.map((a) => (
                  <div key={a.id} className="text-xs text-slate-700 dark:text-slate-300">
                    <strong>{a.title}</strong> — {a.description}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
