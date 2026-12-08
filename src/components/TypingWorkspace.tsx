import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Hand3DScene } from '../animations/Hand3DScene';
import { processPhysicalKeyInput } from '../keyboard-layouts/inputMethod';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { getNextKeyHint } from '../keyboard-layouts/layouts';
import { PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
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
import { VirtualKeyboard } from './VirtualKeyboard';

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
  theme,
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
  const [show3D, setShow3D] = useState(show3DHandsDefault);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const completedReportedRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const pressTimerRef = useRef<number | null>(null);

  // Reset engine whenever lesson target text or language changes
  useEffect(() => {
    setEngine(createTypingEngine(targetText, languageId));
    setPhoneticBuffer('');
    setPressedCode(null);
    setNowTick(Date.now());
    completedReportedRef.current = false;
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [targetText, languageId]);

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
    pressTimerRef.current = window.setTimeout(() => setPressedCode(null), 160);
  }, []);

  const handleRestart = () => {
    setEngine(createTypingEngine(targetText, languageId));
    setPhoneticBuffer('');
    setPressedCode(null);
    setNowTick(Date.now());
    completedReportedRef.current = false;
    inputRef.current?.focus();
  };

  const handlePauseToggle = () => {
    const t = Date.now();
    setEngine((prev) =>
      prev.isPaused ? resumeTypingEngine(prev, t) : pauseTypingEngine(prev, t)
    );
    setNowTick(t);
    if (engine.isPaused) {
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Shift') {
      setShiftDown(true);
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    // Allow native OS IME composition if user uses Windows IME directly
    if (e.nativeEvent.isComposing || e.key === 'Process') return;

    if (engine.isPaused || engine.isCompleted) {
      e.preventDefault();
      return;
    }

    const res = processPhysicalKeyInput({
      layoutId,
      code: e.code,
      key: e.key,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      altKey: e.altKey,
      metaKey: e.metaKey,
      currentText: engine.typedText,
      phoneticBuffer,
      customOverrides,
    });

    if (res.handled) {
      e.preventDefault();
      flashPressedKey(e.code);
      const now = Date.now();
      const nextState = applyTypedText(engine, res.nextText, now);
      const addedError = nextState.errorCount > engine.errorCount;
      soundEngine.playKeystroke(!addedError);
      setEngine(nextState);
      setPhoneticBuffer(res.nextPhoneticBuffer);
      setNowTick(now);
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

    const res = processPhysicalKeyInput({
      layoutId,
      code: spec.code,
      key: syntheticKey,
      shiftKey: shiftUsed,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      currentText: engine.typedText,
      phoneticBuffer,
      customOverrides,
    });

    if (res.handled) {
      flashPressedKey(spec.code);
      const now = Date.now();
      const nextState = applyTypedText(engine, res.nextText, now);
      const addedError = nextState.errorCount > engine.errorCount;
      soundEngine.playKeystroke(!addedError);
      setEngine(nextState);
      setPhoneticBuffer(res.nextPhoneticBuffer);
      setNowTick(now);
      inputRef.current?.focus();
    }
  };

  const elapsedSeconds = Math.floor(snapshot.elapsedMs / 1000);
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const ss = String(elapsedSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      {/* Header + Live Metrics Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h2>
          {subtitle || instructions ? (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 max-w-2xl">
              {instructions ?? subtitle}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-5 shrink-0">
          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Speed
            </div>
            <div
              className="text-xl font-semibold font-mono tabular-nums text-sky-600 dark:text-sky-400"
              data-testid="live-wpm"
            >
              {snapshot.netWpm} <span className="text-xs font-normal">WPM</span>
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Accuracy
            </div>
            <div
              className="text-xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400"
              data-testid="live-accuracy"
            >
              {snapshot.accuracy}%
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Errors
            </div>
            <div
              className="text-xl font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400"
              data-testid="live-errors"
            >
              {engine.errorCount}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Time
            </div>
            <div className="text-xl font-semibold font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {mm}:{ss}
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
            <span>Lesson Progress</span>
            <span className="font-mono tabular-nums">{snapshot.progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-150"
              style={{ width: `${snapshot.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePauseToggle}
            disabled={engine.startedAtMs === null || engine.isCompleted}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {engine.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {engine.isPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
          <button
            type="button"
            onClick={() => setShowKeyboard((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showKeyboard ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showKeyboard ? 'Hide Keys' : 'Show Keys'}
          </button>
          <button
            type="button"
            onClick={() => setShow3D((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {show3D ? 'Hide 3D Hands' : 'Show 3D Hands'}
          </button>
        </div>
      </div>

      {/* Target Passage & Typing Capture Area */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 cursor-text"
      >
        <div
          dir={langMeta.direction}
          className={`${langMeta.fontClass} leading-relaxed tracking-wide select-none break-words`}
          style={{ fontSize: `${fontSizePx}px` }}
          data-testid="typing-target-display"
        >
          {snapshot.evaluated.map((g) => {
            let cls = 'text-slate-400 dark:text-slate-500';
            if (g.status === 'correct') {
              cls = 'text-emerald-700 dark:text-emerald-400';
            } else if (g.status === 'incorrect') {
              cls =
                'text-rose-700 dark:text-rose-300 bg-rose-500/15 rounded px-0.5 underline decoration-rose-500';
            } else if (g.status === 'composing') {
              cls =
                'text-amber-700 dark:text-amber-300 bg-amber-500/15 rounded px-0.5 border-b-2 border-amber-500';
            } else if (g.status === 'current') {
              cls =
                'text-slate-900 dark:text-white bg-sky-500/20 rounded px-0.5 border-b-2 border-sky-600';
            }
            return (
              <span key={g.index} className={cls}>
                {g.target === ' ' && g.status === 'incorrect' ? '␣' : g.target}
              </span>
            );
          })}
        </div>

        {/* Dedicated accessible input area synced with engine */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label
            htmlFor="typing-workspace-input"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
          >
            {engine.isPaused
              ? 'Session paused — click Resume to continue typing'
              : `Type here (${langMeta.nativeName} · ${langMeta.direction.toUpperCase()})`}
          </label>
          <textarea
            id="typing-workspace-input"
            ref={inputRef}
            rows={2}
            dir={langMeta.direction}
            value={engine.typedText}
            onChange={(e) => {
              // Handles OS native IME composition results cleanly
              if (engine.isPaused || engine.isCompleted) return;
              const now = Date.now();
              setEngine((prev) => applyTypedText(prev, e.target.value, now));
              setNowTick(now);
            }}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            disabled={engine.isPaused || engine.isCompleted}
            placeholder={
              langMeta.direction === 'rtl'
                ? 'ابدأ الكتابة هنا...'
                : languageId === 'bn'
                ? 'এখানে টাইপ করা শুরু করুন...'
                : 'Start typing the passage above...'
            }
            className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 resize-none ${langMeta.fontClass}`}
          />
        </div>

        {/* Completion Banner */}
        {snapshot.isCompleted ? (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3.5"
            data-testid="lesson-complete-banner"
          >
            <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div className="text-sm">
                <strong>Completed</strong> · {snapshot.netWpm} Net WPM · {snapshot.accuracy}%
                Accuracy · Saved to local database
              </div>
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
                  Next Lesson
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Synchronized Virtual Keyboard + 3D Hands */}
      <div
        className={`grid gap-4 ${
          show3D && showKeyboard ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {showKeyboard ? (
          <div className={show3D ? 'xl:col-span-7' : ''}>
            <VirtualKeyboard
              layoutId={layoutId}
              customOverrides={customOverrides}
              nextKeyCode={nextHint?.code ?? null}
              pressedKeyCode={pressedCode}
              shiftActive={shiftDown}
              shiftRequired={Boolean(nextHint?.shiftRequired)}
              phoneticHint={nextHint?.phoneticHint}
              onVirtualKeyClick={handleVirtualKeyClick}
            />
          </div>
        ) : null}

        {show3D ? (
          <div className={showKeyboard ? 'xl:col-span-5' : ''}>
            <Hand3DScene
              targetKeyCode={nextHint?.code ?? null}
              targetFinger={nextHint?.fingerId ?? null}
              pressedKeyCode={pressedCode}
              shiftRequired={Boolean(nextHint?.shiftRequired)}
              animationsEnabled={animationsEnabled}
              compact
              theme={theme}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
};
