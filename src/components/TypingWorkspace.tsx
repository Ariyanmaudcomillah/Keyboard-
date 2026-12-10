import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Hand,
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
  const [shiftDown, setShiftDown] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [showHands, setShowHands] = useState(show3DHandsDefault);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const completedReportedRef = useRef(false);
  const advancedForLessonRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const pressTimerRef = useRef<number | null>(null);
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
    setNowTick(Date.now());
    completedReportedRef.current = false;
    advancedForLessonRef.current = false;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(focusTimer);
  }, [targetText, languageId]);

  // Keep active character scrolled neatly into view inside compact passage box
  useEffect(() => {
    currentCharRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [engine.typedText]);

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

  const handleRestart = useCallback(() => {
    setEngine(createTypingEngine(targetText, languageId));
    setPhoneticBuffer('');
    setPressedCode(null);
    setNowTick(Date.now());
    completedReportedRef.current = false;
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
  }, [targetText, languageId]);

  const handlePauseToggle = () => {
    const t = Date.now();
    const wasPaused = engine.isPaused;
    setEngine((prev) =>
      prev.isPaused ? resumeTypingEngine(prev, t) : pauseTypingEngine(prev, t)
    );
    setNowTick(t);
    if (wasPaused) {
      window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
    }
  };

  const applyPhysicalInput = useCallback(
    (code: string, key: string, shiftKey: boolean): boolean => {
      const curr = engineRef.current;
      if (curr.isPaused || curr.isCompleted) return false;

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

      flashPressedKey(code);
      const now = Date.now();
      const nextState = applyTypedText(curr, res.nextText, now);
      const addedError = nextState.errorCount > curr.errorCount;
      soundEngine.playKeystroke(!addedError);
      setEngine(nextState);
      setPhoneticBuffer(res.nextPhoneticBuffer);
      setNowTick(now);
      return true;
    },
    [layoutId, customOverrides, flashPressedKey]
  );

  // Global window keyboard capture:
  // 1) Press Enter when a lesson finishes to automatically start the Next Lesson!
  // 2) Start typing right away without ever needing to click inside an input box!
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftDown(true);
        return;
      }
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.isComposing || e.key === 'Process') return;

      // If our inline textarea already has focus, its React onKeyDown handles it
      if (document.activeElement === inputRef.current) return;

      // Advance to next lesson on Enter once lesson is completed
      if (snapshot.isCompleted) {
        if (e.key === 'Enter' && !e.repeat && !advancedForLessonRef.current) {
          e.preventDefault();
          advancedForLessonRef.current = true;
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

      // Auto-focus and immediately apply the very first keystroke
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
  }, [snapshot.isCompleted, hasNextLesson, onNextLesson, handleRestart, applyPhysicalInput]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Shift') {
      setShiftDown(true);
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.nativeEvent.isComposing || e.key === 'Process') return;

    if (engine.isCompleted) {
      if (e.key === 'Enter' && !e.repeat && !advancedForLessonRef.current) {
        e.preventDefault();
        e.stopPropagation();
        advancedForLessonRef.current = true;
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
    <div className="space-y-2.5">
      {/* Compact Header, Live Metrics & Progress Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h2>
            {subtitle || instructions ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xl">
                {instructions ?? subtitle}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span>
                <span className="text-slate-400 mr-1">WPM</span>
                <strong className="text-sm text-sky-600 dark:text-sky-400" data-testid="live-wpm">
                  {snapshot.netWpm}
                </strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                <span className="text-slate-400 mr-1">Acc</span>
                <strong
                  className="text-sm text-emerald-600 dark:text-emerald-400"
                  data-testid="live-accuracy"
                >
                  {snapshot.accuracy}%
                </strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                <span className="text-slate-400 mr-1">Err</span>
                <strong className="text-sm text-rose-600 dark:text-rose-400" data-testid="live-errors">
                  {engine.errorCount}
                </strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <strong className="text-sm text-slate-700 dark:text-slate-200">
                {mm}:{ss}
              </strong>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePauseToggle}
                disabled={engine.startedAtMs === null || engine.isCompleted}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {engine.isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {engine.isPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Restart
              </button>
              <button
                type="button"
                onClick={() => setShowKeyboard((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showKeyboard ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {showKeyboard ? 'Hide Keys' : 'Show Keys'}
              </button>
              {showKeyboard ? (
                <button
                  type="button"
                  onClick={() => setShowHands((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Hand className="w-3 h-3" />
                  {showHands ? 'Hide Hands' : 'Show Hands'}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-150"
              style={{ width: `${snapshot.progressPercent}%` }}
            />
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 w-9 text-right">
            {snapshot.progressPercent}%
          </span>
        </div>
      </div>

      {/* Prompt & Live Target Passage Card (Always in View + Instant Cursor) */}
      <div
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
        className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 shadow-sm cursor-text"
      >
        {/* Subtle Typing.com-style Finger Guidance Line */}
        {!snapshot.isCompleted ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {engine.isPaused ? (
                <strong className="text-amber-600 dark:text-amber-400">
                  Paused — click Resume to continue
                </strong>
              ) : nextHint ? (
                <>
                  Use{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {FINGER_INFO[nextHint.fingerId].label}
                  </strong>{' '}
                  to type{' '}
                  <span className="inline-block font-mono font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded px-1.5 py-0.5 ml-0.5">
                    {expectedDisplayKey}
                  </span>
                  {nextHint.phoneticHint ? (
                    <span className="ml-2 font-mono text-slate-500">
                      (Phonetic: {nextHint.phoneticHint})
                    </span>
                  ) : null}
                </>
              ) : (
                <span>Type the passage below — keyboard is active immediately</span>
              )}
            </span>
            <span className="text-[11px] text-slate-400">
              {langMeta.nativeName} · {langMeta.direction.toUpperCase()}
            </span>
          </div>
        ) : null}

        {/* Target Passage with Active Cursor Highlight */}
        <div
          dir={langMeta.direction}
          className={`${langMeta.fontClass} leading-relaxed tracking-wide select-none break-words max-h-28 overflow-y-auto pr-1`}
          style={{ fontSize: `${Math.min(fontSizePx, 24)}px` }}
          data-testid="typing-target-display"
        >
          {snapshot.evaluated.map((g) => {
            const isCurrent = g.status === 'current';
            let cls = 'text-slate-400 dark:text-slate-500';
            if (g.status === 'correct') {
              cls = 'text-emerald-700 dark:text-emerald-400';
            } else if (g.status === 'incorrect') {
              cls =
                'text-rose-700 dark:text-rose-300 bg-rose-500/15 rounded px-0.5 underline decoration-rose-500';
            } else if (g.status === 'composing') {
              cls =
                'text-amber-700 dark:text-amber-300 bg-amber-500/15 rounded px-0.5 border-b-2 border-amber-500';
            } else if (isCurrent) {
              cls =
                'relative text-slate-900 dark:text-white bg-sky-500/20 rounded px-0.5 border-b-2 border-sky-600';
            }
            return (
              <span
                key={g.index}
                ref={isCurrent ? currentCharRef : undefined}
                className={cls}
              >
                {isCurrent ? (
                  <span
                    aria-hidden="true"
                    className="inline-block w-[2px] h-[1em] bg-sky-600 dark:bg-sky-400 align-text-bottom mr-[1px] animate-pulse"
                  />
                ) : null}
                {g.target === ' ' && g.status === 'incorrect' ? '␣' : g.target}
              </span>
            );
          })}
        </div>

        {/* Slim Compact Accessible Input Bar (Auto-Focused; No Click Required) */}
        <div className="mt-2.5 flex items-center gap-2">
          <label htmlFor="typing-workspace-input" className="sr-only">
            Type the passage above ({langMeta.nativeName})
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
              setEngine((prev) => applyTypedText(prev, e.target.value, now));
              setNowTick(now);
            }}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            readOnly={engine.isPaused || engine.isCompleted}
            placeholder={
              engine.isPaused
                ? 'Paused...'
                : langMeta.direction === 'rtl'
                ? 'ابدأ الكتابة مباشرة...'
                : languageId === 'bn'
                ? 'ক্লিক ছাড়াই সরাসরি টাইপ শুরু করুন...'
                : 'Start typing directly — cursor is already active...'
            }
            className={`w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 resize-none leading-snug ${langMeta.fontClass}`}
          />
        </div>

        {/* Completion Banner with Enter-to-Advance */}
        {snapshot.isCompleted ? (
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5"
            data-testid="lesson-complete-banner"
          >
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                <strong>Completed</strong> · {snapshot.netWpm} Net WPM · {snapshot.accuracy}% Accuracy
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Practice Again
              </button>
              {hasNextLesson && onNextLesson ? (
                <button
                  type="button"
                  onClick={onNextLesson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Next Lesson (Enter)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Unified Typing.com-Style Keyboard + Smooth Animated Translucent 2D Hands */}
      {showKeyboard ? (
        <InteractiveHandKeyboard
          layoutId={layoutId}
          customOverrides={customOverrides}
          activeFinger={nextHint?.fingerId ?? null}
          activeKeyCode={nextHint?.code ?? null}
          activeKeyLabel={expectedDisplayKey || undefined}
          pressedKeyCode={pressedCode}
          shiftActive={shiftDown}
          shiftRequired={Boolean(nextHint?.shiftRequired)}
          phoneticHint={nextHint?.phoneticHint}
          showHands={showHands}
          animationsEnabled={animationsEnabled}
          onVirtualKeyClick={handleVirtualKeyClick}
        />
      ) : null}
    </div>
  );
};
