import { calculateAccuracy, calculateGrossWpm, calculateNetWpm, countWords } from './metrics';
import { splitGraphemes } from './unicode';

export type GraphemeStatus = 'pending' | 'current' | 'correct' | 'incorrect' | 'composing';

export interface EvaluatedGrapheme {
  index: number;
  target: string;
  typed: string;
  status: GraphemeStatus;
}

export interface TypingErrorEvent {
  expected: string;
  actual: string;
}

export interface TypingEngineState {
  targetText: string;
  locale: string;
  targetGraphemes: string[];
  typedText: string;
  typedGraphemes: string[];
  startedAtMs: number | null;
  pausedAtMs: number | null;
  totalPausedMs: number;
  finishedAtMs: number | null;
  totalKeystrokes: number;
  errorCount: number;
  correctCount: number;
  isPaused: boolean;
  isCompleted: boolean;
  hasActiveError: boolean;
  lastWrongChar: string | null;
  errorLog: TypingErrorEvent[];
}

export interface TypingSnapshot {
  evaluated: EvaluatedGrapheme[];
  activeIndex: number;
  nextExpectedGrapheme: string;
  elapsedMs: number;
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalAttempted: number;
  progressPercent: number;
  wordsTyped: number;
  isCompleted: boolean;
  isPaused: boolean;
  hasActiveError: boolean;
  lastWrongChar: string | null;
}

export interface ApplyTypedOptions {
  blockOnError?: boolean;
}

export function createTypingEngine(targetText: string, locale = 'en'): TypingEngineState {
  const normalizedTarget = targetText.normalize('NFC');
  return {
    targetText: normalizedTarget,
    locale,
    targetGraphemes: splitGraphemes(normalizedTarget, locale),
    typedText: '',
    typedGraphemes: [],
    startedAtMs: null,
    pausedAtMs: null,
    totalPausedMs: 0,
    finishedAtMs: null,
    totalKeystrokes: 0,
    errorCount: 0,
    correctCount: 0,
    isPaused: false,
    isCompleted: false,
    hasActiveError: false,
    lastWrongChar: null,
    errorLog: [],
  };
}

export function pauseTypingEngine(state: TypingEngineState, nowMs = Date.now()): TypingEngineState {
  if (state.isPaused || state.isCompleted || state.startedAtMs === null) {
    return state;
  }
  return {
    ...state,
    isPaused: true,
    pausedAtMs: nowMs,
  };
}

export function resumeTypingEngine(state: TypingEngineState, nowMs = Date.now()): TypingEngineState {
  if (!state.isPaused || state.pausedAtMs === null) {
    return state;
  }
  return {
    ...state,
    isPaused: false,
    totalPausedMs: state.totalPausedMs + Math.max(0, nowMs - state.pausedAtMs),
    pausedAtMs: null,
  };
}

export function getActiveElapsedMs(state: TypingEngineState, nowMs = Date.now()): number {
  if (state.startedAtMs === null) return 0;
  const endRef =
    state.finishedAtMs !== null
      ? state.finishedAtMs
      : state.isPaused && state.pausedAtMs !== null
      ? state.pausedAtMs
      : nowMs;
  return Math.max(0, endRef - state.startedAtMs - state.totalPausedMs);
}

/**
 * Aligns typed code-points against target grapheme clusters so multi-codepoint
 * characters (Bangla conjuncts / kar signs, Arabic/Urdu marks) remain intact
 * while typing progresses smoothly.
 */
function alignTypedToTargetGraphemes(
  typedText: string,
  targetGraphemes: string[],
  locale: string
): string[] {
  const normalizedTyped = typedText.normalize('NFC');
  if (!normalizedTyped) return [];

  const result: string[] = [];
  let cursor = 0;

  for (let i = 0; i < targetGraphemes.length && cursor < normalizedTyped.length; i++) {
    const target = targetGraphemes[i];
    const remaining = normalizedTyped.slice(cursor);

    if (remaining.startsWith(target)) {
      result.push(target);
      cursor += target.length;
      continue;
    }

    // Check if remaining is an active prefix of the multi-codepoint target grapheme
    if (
      target.length > remaining.length &&
      target.startsWith(remaining)
    ) {
      result.push(remaining);
      cursor += remaining.length;
      break;
    }

    // Otherwise consume one grapheme from typed text
    const typedClusters = splitGraphemes(remaining, locale);
    const first = typedClusters[0] ?? remaining.slice(0, 1);
    result.push(first);
    cursor += first.length;
  }

  return result;
}

export function applyTypedText(
  state: TypingEngineState,
  nextTypedText: string,
  nowMs = Date.now(),
  options?: ApplyTypedOptions
): TypingEngineState {
  if (state.isPaused || state.isCompleted) {
    return state;
  }

  const blockOnError = Boolean(options?.blockOnError);
  const normalizedNext = nextTypedText.normalize('NFC');
  const startedAtMs = state.startedAtMs === null && normalizedNext.length > 0 ? nowMs : state.startedAtMs;

  const prevLen = Array.from(state.typedText).length;
  const nextLen = Array.from(normalizedNext).length;

  let totalKeystrokes = state.totalKeystrokes;
  let errorCount = state.errorCount;
  const errorLog = [...state.errorLog];

  const nextGraphemes = alignTypedToTargetGraphemes(
    normalizedNext,
    state.targetGraphemes,
    state.locale
  );

  // Detect newly added character errors
  let hasActiveError = false;
  let lastWrongChar: string | null = null;

  if (nextLen > prevLen) {
    totalKeystrokes += nextLen - prevLen;
    const activeIdx = Math.max(0, nextGraphemes.length - 1);
    const expected = state.targetGraphemes[activeIdx];
    const actual = nextGraphemes[activeIdx];
    const isMismatch =
      expected !== undefined &&
      actual !== undefined &&
      actual !== expected &&
      !expected.startsWith(actual);

    if (isMismatch) {
      errorCount += 1;
      errorLog.push({ expected, actual });
      hasActiveError = true;
      lastWrongChar = actual;

      if (blockOnError) {
        // Strict typing-tutor behavior: keep cursor on the expected character,
        // do NOT insert the wrong character, and mark the active key as red warning.
        return {
          ...state,
          startedAtMs,
          totalKeystrokes,
          errorCount,
          hasActiveError: true,
          lastWrongChar: actual,
          errorLog,
        };
      }
    }
  }

  let correctCount = 0;
  for (let i = 0; i < nextGraphemes.length; i++) {
    if (nextGraphemes[i] === state.targetGraphemes[i]) {
      correctCount += Array.from(state.targetGraphemes[i]).length;
    }
  }

  const isCompleted =
    nextGraphemes.length >= state.targetGraphemes.length &&
    state.targetGraphemes.length > 0 &&
    nextGraphemes[state.targetGraphemes.length - 1] !== undefined &&
    (nextGraphemes[state.targetGraphemes.length - 1] ===
      state.targetGraphemes[state.targetGraphemes.length - 1] ||
      normalizedNext.length >= state.targetText.length);

  return {
    ...state,
    typedText: normalizedNext,
    typedGraphemes: nextGraphemes,
    startedAtMs,
    finishedAtMs: isCompleted ? nowMs : null,
    totalKeystrokes,
    errorCount,
    correctCount,
    isCompleted,
    hasActiveError,
    lastWrongChar,
    errorLog,
  };
}

export function getTypingSnapshot(
  state: TypingEngineState,
  nowMs = Date.now()
): TypingSnapshot {
  const evaluated: EvaluatedGrapheme[] = [];
  let correctGraphemes = 0;
  let incorrectGraphemes = 0;
  let activeIndex = state.typedGraphemes.length;

  for (let i = 0; i < state.targetGraphemes.length; i++) {
    const target = state.targetGraphemes[i];
    const typed = state.typedGraphemes[i];

    if (typed === undefined) {
      evaluated.push({
        index: i,
        target,
        typed: '',
        status: i === activeIndex && !state.isCompleted ? 'current' : 'pending',
      });
    } else if (typed === target) {
      correctGraphemes += 1;
      evaluated.push({ index: i, target, typed, status: 'correct' });
    } else if (target.startsWith(typed) && typed.length < target.length) {
      activeIndex = i;
      evaluated.push({ index: i, target, typed, status: 'composing' });
    } else {
      incorrectGraphemes += 1;
      evaluated.push({ index: i, target, typed, status: 'incorrect' });
    }
  }

  if (activeIndex >= state.targetGraphemes.length) {
    activeIndex = Math.max(0, state.targetGraphemes.length - 1);
  }

  const elapsedMs = getActiveElapsedMs(state, nowMs);
  const correctCodePoints = evaluated
    .filter((g) => g.status === 'correct')
    .reduce((acc, g) => acc + Array.from(g.target).length, 0);
  const attemptedCodePoints = Array.from(state.typedText).length;

  const grossWpm = calculateGrossWpm(attemptedCodePoints, elapsedMs);
  const netWpm = calculateNetWpm(correctCodePoints, elapsedMs);
  const accuracy = calculateAccuracy(
    Math.max(0, state.totalKeystrokes - state.errorCount),
    state.totalKeystrokes
  );

  const progressPercent =
    state.targetGraphemes.length === 0
      ? 0
      : Math.min(100, Math.round((correctGraphemes / state.targetGraphemes.length) * 100));

  const nextExpectedGrapheme = state.isCompleted
    ? ''
    : state.targetGraphemes[activeIndex] ?? '';

  return {
    evaluated,
    activeIndex,
    nextExpectedGrapheme,
    elapsedMs,
    grossWpm,
    netWpm,
    accuracy,
    correctChars: correctCodePoints,
    incorrectChars: incorrectGraphemes,
    totalAttempted: attemptedCodePoints,
    progressPercent,
    wordsTyped: countWords(state.typedText),
    isCompleted: state.isCompleted,
    isPaused: state.isPaused,
    hasActiveError: state.hasActiveError,
    lastWrongChar: state.lastWrongChar,
  };
}
