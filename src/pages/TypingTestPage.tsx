import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Timer } from 'lucide-react';
import { processPhysicalKeyInput } from '../keyboard-layouts/inputMethod';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { SPEED_TEST_PASSAGES } from '../lesson-engine/gameContent';
import { TypingTestResult, UserProfile, UserSettings } from '../shared/types';
import {
  applyTypedText,
  createTypingEngine,
  getTypingSnapshot,
  TypingEngineState,
} from '../typing-engine/engine';
import { soundEngine } from '../utils/soundEngine';

interface TypingTestPageProps {
  user: UserProfile;
  settings: UserSettings;
  recentTests: TypingTestResult[];
  onSaveTest: (
    result: Omit<TypingTestResult, 'id' | 'createdAt'>
  ) => Promise<TypingTestResult>;
}

const PRESET_DURATIONS = [
  { label: '1 min', sec: 60 },
  { label: '2 min', sec: 120 },
  { label: '3 min', sec: 180 },
  { label: '5 min', sec: 300 },
  { label: '10 min', sec: 600 },
];

export const TypingTestPage: React.FC<TypingTestPageProps> = ({
  user,
  settings,
  recentTests,
  onSaveTest,
}) => {
  const langMeta = LANGUAGES[user.preferredLanguage];
  const [durationSec, setDurationSec] = useState<number>(
    settings.defaultTestDurationSec || 60
  );
  const [customMinutes, setCustomMinutes] = useState<string>('4');
  const [passageSeed, setPassageSeed] = useState(0);

  const targetText = useMemo(() => {
    const passages = SPEED_TEST_PASSAGES[user.preferredLanguage];
    const base = passages[passageSeed % passages.length];
    // Repeat passage for longer 5m/10m tests so typist never runs out of words
    const repeats = durationSec >= 300 ? 4 : durationSec >= 180 ? 3 : 2;
    return Array.from({ length: repeats }, () => base).join(' ');
  }, [user.preferredLanguage, passageSeed, durationSec]);

  const [engine, setEngine] = useState<TypingEngineState>(() =>
    createTypingEngine(targetText, user.preferredLanguage)
  );
  const [phoneticBuffer, setPhoneticBuffer] = useState('');
  const [remainingSec, setRemainingSec] = useState<number>(durationSec);
  const [testRunning, setTestRunning] = useState(false);
  const [finishedResult, setFinishedResult] = useState<TypingTestResult | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const savedLockRef = useRef(false);

  const resetTest = (nextDuration = durationSec) => {
    setEngine(createTypingEngine(targetText, user.preferredLanguage));
    setPhoneticBuffer('');
    setRemainingSec(nextDuration);
    setTestRunning(false);
    setFinishedResult(null);
    savedLockRef.current = false;
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  useEffect(() => {
    resetTest(durationSec);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetText, user.preferredLanguage]);

  const finalizeTest = async (currentEngine: TypingEngineState, elapsedOverrideMs?: number) => {
    if (savedLockRef.current) return;
    savedLockRef.current = true;
    setTestRunning(false);

    const now = Date.now();
    const snap = getTypingSnapshot(currentEngine, now);
    const actualDuration =
      elapsedOverrideMs !== undefined
        ? Math.max(1, Math.round(elapsedOverrideMs / 1000))
        : Math.max(1, durationSec - remainingSec);

    const elapsedForCalc = Math.max(1000, actualDuration * 1000);
    const grossWpm = Math.round((snap.totalAttempted / 5) / (elapsedForCalc / 60000));
    const netWpm = Math.round((snap.correctChars / 5) / (elapsedForCalc / 60000));

    soundEngine.playSuccessChime();
    const saved = await onSaveTest({
      userId: user.id,
      languageId: user.preferredLanguage,
      layoutId: user.preferredLayout,
      durationSec: actualDuration,
      grossWpm,
      netWpm,
      accuracy: snap.accuracy,
      correctChars: snap.correctChars,
      incorrectChars: snap.incorrectChars,
      totalWords: snap.wordsTyped,
    });
    setFinishedResult(saved);
  };

  useEffect(() => {
    if (!testRunning || finishedResult) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void finalizeTest(engine, durationSec * 1000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testRunning, finishedResult, engine, durationSec]);

  const liveSnapshot = useMemo(
    () => getTypingSnapshot(engine, Date.now()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engine, remainingSec]
  );

  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (finishedResult) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing || e.key === 'Process') return;
      if (document.activeElement === inputRef.current) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tag === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
      inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onWindowKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onWindowKeyDown, { capture: true });
  }, [finishedResult]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (finishedResult) {
      e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.nativeEvent.isComposing || e.key === 'Process') return;

    const res = processPhysicalKeyInput({
      layoutId: user.preferredLayout,
      code: e.code,
      key: e.key,
      shiftKey: e.shiftKey,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      currentText: engine.typedText,
      phoneticBuffer,
      customOverrides: settings.customLayoutMappings,
    });

    if (res.handled) {
      e.preventDefault();
      if (!testRunning) setTestRunning(true);
      const next = applyTypedText(engine, res.nextText, Date.now());
      soundEngine.playKeystroke(next.errorCount === engine.errorCount);
      setEngine(next);
      setPhoneticBuffer(res.nextPhoneticBuffer);
      if (next.isCompleted) {
        void finalizeTest(next);
      }
    }
  };

  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');

  return (
    <div className="space-y-5">
      {/* Duration Selector Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
            Test Duration:
          </span>
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {PRESET_DURATIONS.map((p) => (
              <button
                key={p.sec}
                type="button"
                onClick={() => {
                  setDurationSec(p.sec);
                  resetTest(p.sec);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  durationSec === p.sec
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 ml-1">
            <input
              type="number"
              min={1}
              max={30}
              aria-label="Custom test minutes"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              className="w-16 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs font-mono text-center"
            />
            <button
              type="button"
              onClick={() => {
                const mins = Math.max(1, Math.min(30, Number(customMinutes) || 1));
                const sec = mins * 60;
                setDurationSec(sec);
                resetTest(sec);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Set Custom (min)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-1.5 font-mono text-xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
            <Timer className="w-5 h-5" />
            <span data-testid="test-timer-display">{mm}:{ss}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPassageSeed((s) => s + 1);
              resetTest(durationSec);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Test
          </button>
          {testRunning && !finishedResult ? (
            <button
              type="button"
              onClick={() => void finalizeTest(engine)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Finish Early
            </button>
          ) : null}
        </div>
      </div>

      {/* Test Passage + Input */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 cursor-text"
      >
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {langMeta.name} ({langMeta.nativeName}) · {user.preferredLayout}
          </span>
          <span className="font-mono tabular-nums">
            Live Net: {liveSnapshot.netWpm} WPM · Gross: {liveSnapshot.grossWpm} WPM · Accuracy:{' '}
            {liveSnapshot.accuracy}%
          </span>
        </div>

        <div
          dir={langMeta.direction}
          className={`${langMeta.fontClass} leading-relaxed max-h-44 overflow-y-auto pr-2 select-none`}
          style={{ fontSize: `${settings.fontSizePx}px` }}
        >
          {liveSnapshot.evaluated.map((g) => {
            let cls = 'text-slate-400 dark:text-slate-500';
            if (g.status === 'correct') cls = 'text-emerald-700 dark:text-emerald-400';
            else if (g.status === 'incorrect')
              cls = 'text-rose-700 dark:text-rose-300 bg-rose-500/15 rounded px-0.5';
            else if (g.status === 'composing')
              cls = 'text-amber-600 bg-amber-500/15 rounded px-0.5';
            else if (g.status === 'current')
              cls = 'text-slate-900 dark:text-white bg-sky-500/20 rounded px-0.5 border-b-2 border-sky-600';
            return (
              <span key={g.index} className={cls}>
                {g.target}
              </span>
            );
          })}
        </div>

        <textarea
          ref={inputRef}
          autoFocus
          rows={3}
          dir={langMeta.direction}
          value={engine.typedText}
          disabled={Boolean(finishedResult)}
          onChange={(e) => {
            if (finishedResult) return;
            if (!testRunning) setTestRunning(true);
            setEngine((prev) => applyTypedText(prev, e.target.value, Date.now()));
          }}
          onKeyDown={handleKeyDown}
          placeholder="Begin typing to start the countdown timer..."
          aria-label="Speed test typing input"
          className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 resize-none ${langMeta.fontClass}`}
        />
      </div>

      {/* Results Summary Card */}
      {finishedResult ? (
        <div
          className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-4"
          data-testid="speed-test-result"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              Speed Test Complete — Result Saved to SQLite
            </div>
            <button
              type="button"
              onClick={() => resetTest(durationSec)}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer"
            >
              Take Another Test
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono tabular-nums">
            <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Net WPM</div>
              <div className="text-xl font-bold text-sky-600 dark:text-sky-400">
                {finishedResult.netWpm}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Gross WPM</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {finishedResult.grossWpm}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Accuracy</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {finishedResult.accuracy}%
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Correct Chars</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {finishedResult.correctChars}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Incorrect Chars</div>
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400">
                {finishedResult.incorrectChars}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Total Words</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {finishedResult.totalWords}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* History Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Recorded Speed Test History
        </h3>
        {recentTests.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No completed speed tests saved yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Language</th>
                  <th className="py-2 pr-3 font-medium text-right">Duration</th>
                  <th className="py-2 pr-3 font-medium text-right">Gross WPM</th>
                  <th className="py-2 pr-3 font-medium text-right">Net WPM</th>
                  <th className="py-2 font-medium text-right">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {recentTests.slice(0, 10).map((t) => (
                  <tr key={t.id}>
                    <td className="py-2 pr-3 font-sans text-slate-700 dark:text-slate-300">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2 pr-3 font-sans text-slate-600 dark:text-slate-400">
                      {LANGUAGES[t.languageId]?.name}
                    </td>
                    <td className="py-2 pr-3 text-right">{t.durationSec}s</td>
                    <td className="py-2 pr-3 text-right">{t.grossWpm}</td>
                    <td className="py-2 pr-3 text-right font-semibold text-sky-600 dark:text-sky-400">
                      {t.netWpm}
                    </td>
                    <td className="py-2 text-right text-emerald-600 dark:text-emerald-400">
                      {t.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
