import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Hand,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { InteractiveHandKeyboard } from '../animations/Hand2DFallback';
import { processPhysicalKeyInput } from '../keyboard-layouts/inputMethod';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { getNextKeyHint } from '../keyboard-layouts/layouts';
import { FINGER_INFO, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
import {
  CustomLayoutOverrides,
  LanguageId,
  LayoutId,
  ThemeMode,
} from '../shared/types';
import {
  applyTypedText,
  createTypingEngine,
  getTypingSnapshot,
  pauseTypingEngine,
  resumeTypingEngine,
  TypingEngineState,
  TypingSnapshot,
} from '../typing-engine/engine';
import { soundEngine } from '../utils/soundEngine';

export interface TypingCompleteMetrics {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  durationSec: number;
  wordsTyped: number;
  errors: Array<{ expected: string; actual: string }>;
}

interface TypingWorkspaceProps {
  title: string;
  subtitle?: string;
  instructions?: string;
  targetText: string;
  targetWpm?: number;
  languageId: LanguageId;
  layoutId: LayoutId;
  fontSizePx: number;
  theme: ThemeMode;
  animationsEnabled: boolean;
  show3DHandsDefault?: boolean;
  customOverrides?: CustomLayoutOverrides;
  hasNextLesson?: boolean;
  onComplete: (metrics: TypingCompleteMetrics) => void;
  onNextLesson?: () => void;
}

export const TypingWorkspace: React.FC<TypingWorkspaceProps> = ({
  title,
  subtitle,
  instructions,
  targetText,
  targetWpm = 35,
  languageId,
  layoutId,
  fontSizePx,
  animationsEnabled,
  show3DHandsDefault = true,
  customOverrides,
  hasNextLesson = false,
  onComplete,
  onNextLesson,
}) => {
  const langMeta = LANGUAGES[languageId];
  const [engine, setEngine] = useState<TypingEngineState>(() =>
    createTypingEngine(targetText, languageId)
  );
  const [phoneticBuffer, setPhoneticBuffer] = useState('');
  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [wrongKeyCode, setWrongKeyCode] = useState<string | null>(null);
  const [shiftDown, setShiftDown] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [showHands, setShowHands] = useState(show3DHandsDefault);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const completedReportedRef = useRef(false);
  const advancedForLessonRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const currentCharRef = useRef<HTMLSpanElement | null>(null);

  const engineRef = useRef(engine);
  engineRef.current = engine;
  const phoneticBufferRef = useRef(phoneticBuffer);
  phoneticBufferRef.current = phoneticBuffer;

  // Focus input immediately on mount and whenever lesson text or language changes
  useEffect(() => {
    setEngine(createTypingEngine(targetText, languageId));
    setPhoneticBuffer('');
    setPressedCode(null);
    setWrongKeyCode(null);
    setNowTick(Date.now());
    completedReportedRef.current = false;
    advancedForLessonRef.current = false;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(focusTimer);
  }, [targetText, languageId]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    };
  }, []);

  // Keep active character scrolled neatly into view inside compact passage box
  useEffect(() => {
    currentCharRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [engine.typedText, engine.hasActiveError]);

  useEffect(() => {
    if (engine.startedAtMs === null || engine.isPaused || engine.isCompleted) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [engine.startedAtMs, engine.isPaused, engine.isCompleted]);

  const snapshot: TypingSnapshot = useMemo(
    () => getTypingSnapshot(engine, nowTick),
    [engine, nowTick]
  );

  // Trigger completion callback exactly once when target is finished
  useEffect(() => {
    if (snapshot.isCompleted && !completedReportedRef.current) {
      completedReportedRef.current = true;
      soundEngine.playSuccessChime();
      onComplete({
        grossWpm: snapshot.grossWpm,
        netWpm: snapshot.netWpm,
        accuracy: snapshot.accuracy,
        correctChars: snapshot.correctChars,
        incorrectChars: snapshot.incorrectChars,
        durationSec: Math.max(1, Math.round(snapshot.elapsedMs / 1000)),
        wordsTyped: snapshot.wordsTyped,
        errors: engine.errorLog,
      });
    }
  }, [snapshot, engine.errorLog, onComplete]);

  const activeComposingTyped = useMemo(() => {
    const active = snapshot.evaluated[snapshot.activeIndex];
    return active?.status === 'composing' ? active.typed : '';
  }, [snapshot]);

  const nextHint = useMemo(
    () =>
      getNextKeyHint(
        snapshot.nextExpectedGrapheme,
        layoutId,
        customOverrides,
        activeComposingTyped
      ),
    [snapshot.nextExpectedGrapheme, layoutId, customOverrides, activeComposingTyped]
  );

  const flashPressedKey = useCallback((code: string) => {
    setPressedCode(code);
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => setPressedCode(null), 150);
  }, []);

  const flashWrongKey = useCallback((code: string) => {
    setWrongKeyCode(code);
    if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    wrongTimerRef.current = window.setTimeout(() => setWrongKeyCode(null), 420);
  }, []);

  const handleRestart = useCallback(() => {
    setEngine(createTypingEngine(targetText, languageId));
    setPhoneticBuffer('');
    setPressedCode(null);
    setWrongKeyCode(null);
    setNowTick(Date.now());
    completedReportedRef.current = false;
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
  }, [targetText, languageId]);

  const handlePauseToggle = useCallback(() => {
    const t = Date.now();
    const curr = engineRef.current;
    if (curr.startedAtMs === null || curr.isCompleted) return;
    const wasPaused = curr.isPaused;
    soundEngine.playToggle(!wasPaused);
    setEngine((prev) =>
      prev.isPaused ? resumeTypingEngine(prev, t) : pauseTypingEngine(prev, t)
    );
    setNowTick(t);
    if (wasPaused) {
      window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
    }
  }, []);

  const applyPhysicalInput = useCallback(
    (code: string, key: string, shiftKey: boolean): boolean => {
      const curr = engineRef.current;
      if (curr.isPaused || curr.isCompleted) return false;

      // Allow Backspace while warning is shown to clear the warning gently without deleting valid chars
      if (curr.hasActiveError && code === 'Backspace') {
        setEngine((prev) => ({ ...prev, hasActiveError: false, lastWrongChar: null }));
        setWrongKeyCode(null);
        soundEngine.playKeystroke(true);
        return true;
      }

      const res = processPhysicalKeyInput({
        layoutId,
        code,
        key,
        shiftKey,
        ctrlKey: false,
        altKey: false,
        metaKey: false,
        currentText: curr.typedText,
        phoneticBuffer: phoneticBufferRef.current,
        customOverrides,
      });

      if (!res.handled) return false;

      const now = Date.now();
      const nextState = applyTypedText(curr, res.nextText, now, { blockOnError: true });
      const addedError = nextState.errorCount > curr.errorCount;

      if (addedError) {
        soundEngine.playKeystroke(false);
        flashWrongKey(code);
        setPressedCode(null);
        setEngine(nextState);
      } else {
        soundEngine.playKeystroke(true);
        flashPressedKey(code);
        setWrongKeyCode(null);
        setEngine(nextState);
        setPhoneticBuffer(res.nextPhoneticBuffer);
      }

      setNowTick(now);
      return true;
    },
    [layoutId, customOverrides, flashPressedKey, flashWrongKey]
  );

  // Global window keyboard capture:
  // 1) Press Esc to Pause / Resume
  // 2) Press Enter when a lesson finishes to automatically advance to Next Lesson
  // 3) Start typing immediately without needing to click inside an input field
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftDown(true);
        return;
      }
      if (e.key === 'Escape' && !e.repeat) {
        if (engineRef.current.startedAtMs !== null && !engineRef.current.isCompleted) {
          e.preventDefault();
          handlePauseToggle();
        }
        return;
      }
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing || e.key === 'Process') return;

      // If our hidden textarea already has focus, its React onKeyDown handles it
      if (document.activeElement === inputRef.current) return;

      if (snapshot.isCompleted) {
        if (e.key === 'Enter' && !e.repeat && !advancedForLessonRef.current) {
          e.preventDefault();
          advancedForLessonRef.current = true;
          soundEngine.playLessonStart();
          if (hasNextLesson && onNextLesson) {
            onNextLesson();
          } else {
            handleRestart();
          }
        }
        return;
      }

      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tag === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;

      inputRef.current?.focus({ preventScroll: true });
      if (!engineRef.current.isPaused) {
        const handled = applyPhysicalInput(e.code, e.key, e.shiftKey);
        if (handled) {
          e.preventDefault();
        }
      }
    };

    const onWindowKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftDown(false);
    };

    window.addEventListener('keydown', onWindowKeyDown);
    window.addEventListener('keyup', onWindowKeyUp);
    return () => {
      window.removeEventListener('keydown', onWindowKeyDown);
      window.removeEventListener('keyup', onWindowKeyUp);
    };
  }, [
    snapshot.isCompleted,
    hasNextLesson,
    onNextLesson,
    handleRestart,
    handlePauseToggle,
    applyPhysicalInput,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Shift') {
      setShiftDown(true);
      return;
    }
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault();
      e.stopPropagation();
      handlePauseToggle();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.nativeEvent.isComposing || e.key === 'Process') return;

    if (engine.isCompleted) {
      if (e.key === 'Enter' && !e.repeat && !advancedForLessonRef.current) {
        e.preventDefault();
        e.stopPropagation();
        advancedForLessonRef.current = true;
        soundEngine.playLessonStart();
        if (hasNextLesson && onNextLesson) onNextLesson();
        else handleRestart();
      }
      return;
    }

    if (engine.isPaused) {
      e.preventDefault();
      return;
    }

    if (applyPhysicalInput(e.code, e.key, e.shiftKey)) {
      e.preventDefault();
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Shift') setShiftDown(false);
  };

  const handleVirtualKeyClick = (
    spec: PhysicalKeySpec,
    _charOutput: string,
    shiftUsed: boolean
  ) => {
    if (engine.isPaused || engine.isCompleted) return;
    if (spec.code === 'ShiftLeft' || spec.code === 'ShiftRight') {
      soundEngine.playToggle(!shiftDown);
      setShiftDown((s) => !s);
      return;
    }
    const syntheticKey =
      spec.code === 'Backspace'
        ? 'Backspace'
        : spec.code === 'Space'
        ? ' '
        : spec.code === 'Enter'
        ? 'Enter'
        : shiftUsed
        ? spec.shiftLabel ?? spec.qwertyLabel.toUpperCase()
        : spec.qwertyLabel;

    applyPhysicalInput(spec.code, syntheticKey, shiftUsed);
    inputRef.current?.focus({ preventScroll: true });
  };

  const elapsedSeconds = Math.floor(snapshot.elapsedMs / 1000);
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const ss = String(elapsedSeconds % 60).padStart(2, '0');

  const expectedDisplayKey =
    snapshot.nextExpectedGrapheme === ' '
      ? 'Space'
      : snapshot.nextExpectedGrapheme || '';

  return (
    <div className="flex items-start gap-4">
      {/* Main Center Typing Zone */}
      <div className="flex-1 min-w-0 space-y-2.5">
        {/* Compact Desktop Metrics & Controls Bar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] px-4 py-2 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {title}
              </h2>
              {subtitle || instructions ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-md">
                  {instructions ?? subtitle}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                <span>
                  <span className="text-slate-400 mr-1">WPM:</span>
                  <strong className="text-sm text-sky-600 dark:text-sky-400" data-testid="live-wpm">
                    {snapshot.netWpm}
                  </strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span>
                  <span className="text-slate-400 mr-1">Acc:</span>
                  <strong
                    className="text-sm text-emerald-600 dark:text-emerald-400"
                    data-testid="live-accuracy"
                  >
                    {snapshot.accuracy}%
                  </strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span>
                  <span className="text-slate-400 mr-1">Err:</span>
                  <strong className="text-sm text-rose-600 dark:text-rose-400" data-testid="live-errors">
                    {engine.errorCount}
                  </strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <strong className="text-sm text-slate-700 dark:text-slate-200">
                  {mm}:{ss}
                </strong>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="text-slate-500 dark:text-slate-300 font-semibold">
                  {snapshot.progressPercent}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  disabled={engine.startedAtMs === null || engine.isCompleted}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {engine.isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  {engine.isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playToggle(!showKeyboard);
                    setShowKeyboard((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showKeyboard ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showKeyboard ? 'Hide Keys' : 'Show Keys'}
                </button>
                {showKeyboard ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playToggle(!showHands);
                      setShowHands((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Hand className="w-3 h-3" />
                    {showHands ? 'Hide Hands' : 'Show Hands'}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-1.5 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                snapshot.hasActiveError ? 'bg-rose-500' : 'bg-sky-500'
              }`}
              style={{ width: `${snapshot.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Clean Integrated Typing Passage Box (Auto-focused, Zero Redundant Input Clutter) */}
        <div
          onClick={() => inputRef.current?.focus({ preventScroll: true })}
          className={`relative rounded-xl border px-5 py-3.5 shadow-sm cursor-text transition-colors ${
            snapshot.hasActiveError
              ? 'border-rose-500/80 bg-rose-50/40 dark:bg-[#1b1522]'
              : 'border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133]'
          }`}
        >
          {/* Visually hidden accessible textarea for instant keyboard & IME capture */}
          <label htmlFor="typing-workspace-input" className="sr-only">
            Type the passage below ({langMeta.nativeName})
          </label>
          <textarea
            id="typing-workspace-input"
            ref={inputRef}
            autoFocus
            rows={1}
            dir={langMeta.direction}
            value={engine.typedText}
            onChange={(e) => {
              if (engine.isPaused || engine.isCompleted) return;
              const now = Date.now();
              setEngine((prev) =>
                applyTypedText(prev, e.target.value, now, { blockOnError: true })
              );
              setNowTick(now);
            }}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            readOnly={engine.isPaused || engine.isCompleted}
            className="sr-only"
          />

          {/* Compact Guidance & Red Error Warning Header */}
          {!snapshot.isCompleted ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-700/60 text-xs">
              {snapshot.hasActiveError ? (
                <div
                  className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold"
                  data-testid="typing-error-warning"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Wrong key{snapshot.lastWrongChar ? ` "${snapshot.lastWrongChar}"` : ''} — press{' '}
                    <span className="inline-block font-mono bg-rose-500/20 border border-rose-500/60 text-rose-700 dark:text-rose-200 rounded px-1.5 py-0.25">
                      {expectedDisplayKey}
                    </span>
                  </span>
                </div>
              ) : engine.isPaused ? (
                <strong className="text-amber-600 dark:text-amber-400">
                  Paused — press Esc or Resume to continue
                </strong>
              ) : nextHint ? (
                <span className="text-slate-500 dark:text-slate-400">
                  Use{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {FINGER_INFO[nextHint.fingerId].label}
                  </strong>{' '}
                  for{' '}
                  <span className="inline-block font-mono font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-900/50 border border-sky-200 dark:border-sky-700/70 rounded px-1.5 py-0.25 ml-0.5">
                    {expectedDisplayKey}
                  </span>
                  {nextHint.phoneticHint ? (
                    <span className="ml-2 font-mono text-slate-400">
                      (Phonetic: {nextHint.phoneticHint})
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">
                  Start typing — cursor is active
                </span>
              )}

              <span className="text-[11px] text-slate-400 font-mono">
                {langMeta.nativeName} · {langMeta.direction.toUpperCase()}
              </span>
            </div>
          ) : null}

          {/* Target Passage with Crisp Red Warning or Blue Active Cursor */}
          <div
            dir={langMeta.direction}
            className={`${langMeta.fontClass} font-mono leading-relaxed tracking-wide select-none break-words max-h-28 overflow-y-auto pr-1`}
            style={{ fontSize: `${Math.min(Math.max(fontSizePx, 20), 25)}px` }}
            data-testid="typing-target-display"
          >
            {snapshot.evaluated.map((g) => {
              const isCurrent = g.status === 'current';
              const isCurrentError = isCurrent && snapshot.hasActiveError;

              let cls = 'text-slate-400 dark:text-slate-400';
              if (g.status === 'correct') {
                cls = 'text-emerald-600 dark:text-emerald-400';
              } else if (g.status === 'incorrect') {
                cls =
                  'text-rose-700 dark:text-rose-200 bg-rose-600/25 rounded px-0.5 underline decoration-rose-500';
              } else if (g.status === 'composing') {
                cls =
                  'text-amber-700 dark:text-amber-300 bg-amber-500/20 rounded px-0.5 border-b-2 border-amber-500';
              } else if (isCurrentError) {
                cls =
                  'relative text-white bg-rose-600 rounded px-0.5 border-b-2 border-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.6)]';
              } else if (isCurrent) {
                cls =
                  'relative text-slate-900 dark:text-white bg-sky-500/25 rounded px-0.5 border-b-2 border-sky-400';
              }

              return (
                <span
                  key={g.index}
                  ref={isCurrent ? currentCharRef : undefined}
                  data-current-error={isCurrentError ? 'true' : undefined}
                  className={cls}
                >
                  {isCurrent ? (
                    <span
                      aria-hidden="true"
                      className={`inline-block w-[2px] h-[1em] align-text-bottom mr-[1px] ${
                        isCurrentError ? 'bg-rose-200' : 'bg-sky-400 animate-pulse'
                      }`}
                    />
                  ) : null}
                  {g.target === ' ' && isCurrentError
                    ? '␣'
                    : g.target === ' ' && g.status === 'incorrect'
                    ? '␣'
                    : g.target}
                </span>
              );
            })}
          </div>

          {/* Completion Banner with Enter-to-Advance */}
          {snapshot.isCompleted ? (
            <div
              className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5"
              data-testid="lesson-complete-banner"
            >
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Completed</strong> · {snapshot.netWpm} Net WPM · {snapshot.accuracy}% Accuracy
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Practice Again
                </button>
                {hasNextLesson && onNextLesson ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playLessonStart();
                      onNextLesson();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Next Lesson (Enter)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Distraction-Free Color-Coded Keyboard + Seamless Translucent Hands */}
        {showKeyboard ? (
          <InteractiveHandKeyboard
            layoutId={layoutId}
            customOverrides={customOverrides}
            activeFinger={nextHint?.fingerId ?? null}
            activeKeyCode={nextHint?.code ?? null}
            activeKeyLabel={expectedDisplayKey || undefined}
            pressedKeyCode={pressedCode}
            wrongKeyCode={wrongKeyCode}
            hasError={snapshot.hasActiveError}
            shiftActive={shiftDown}
            shiftRequired={Boolean(nextHint?.shiftRequired)}
            phoneticHint={nextHint?.phoneticHint}
            showHands={showHands}
            animationsEnabled={animationsEnabled}
            onVirtualKeyClick={handleVirtualKeyClick}
          />
        ) : null}
      </div>

      {/* Desktop Right-Side Live Feedback & Tips Card (Matches Desktop Pro Reference Layout) */}
      <aside className="hidden xl:flex flex-col gap-3 w-60 shrink-0">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Live Feedback &amp; Tips</span>
          </div>

          <div
            className={`rounded-lg border px-3 py-2.5 text-xs space-y-1.5 ${
              snapshot.hasActiveError
                ? 'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-200'
                : 'border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-[#111929] text-slate-600 dark:text-slate-300'
            }`}
          >
            <div>
              <span className="text-slate-400">Finger Focus: </span>
              <strong className="text-slate-900 dark:text-slate-100">
                {nextHint ? FINGER_INFO[nextHint.fingerId].label : 'Home Row'}
              </strong>
            </div>
            <div>
              <span className="text-slate-400">Current Key: </span>
              <strong
                className={
                  snapshot.hasActiveError
                    ? 'text-rose-600 dark:text-rose-300 font-mono'
                    : 'text-sky-600 dark:text-sky-300 font-mono'
                }
              >
                {expectedDisplayKey || '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-400">Target WPM: </span>
              <strong className="text-emerald-600 dark:text-emerald-400 font-mono">
                {targetWpm}
              </strong>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {snapshot.hasActiveError
              ? 'Correction required: press the highlighted red key to continue.'
              : 'Keep wrists level, relax your shoulders, and return fingers to ASDF / JKL;.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4 space-y-2 shadow-sm">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            Keyboard Shortcuts
          </div>
          <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <li>• <kbd className="font-mono text-slate-700 dark:text-slate-200">Esc</kbd> Pause / Resume</li>
            <li>• <kbd className="font-mono text-slate-700 dark:text-slate-200">Enter</kbd> Next lesson on complete</li>
            <li>• Click any virtual key to test placement</li>
          </ul>
        </div>
      </aside>
    </div>
  );
};
