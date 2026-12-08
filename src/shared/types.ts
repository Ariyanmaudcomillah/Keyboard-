export type LanguageId = 'en' | 'bn' | 'ar' | 'ur';

export type LayoutId =
  | 'en-qwerty'
  | 'bn-phonetic'
  | 'bn-bijoy-style'
  | 'ar-101'
  | 'ur-phonetic';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type ThemeMode = 'light' | 'dark';

export type FingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'L_THUMB'
  | 'R_THUMB'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

export type NavSection =
  | 'dashboard'
  | 'lessons'
  | 'practice'
  | 'test'
  | 'games'
  | 'keyboard'
  | 'guide3d'
  | 'progress'
  | 'certificates'
  | 'profiles'
  | 'settings'
  | 'about';

export interface LanguageMeta {
  id: LanguageId;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
  defaultLayoutId: LayoutId;
  fontClass: string;
}

export interface KeyboardLayoutMeta {
  id: LayoutId;
  languageId: LanguageId;
  name: string;
  description: string;
  isPhonetic: boolean;
  isOfficialDisclaimer?: string;
}

export interface CustomKeyMappingOverride {
  normal?: string;
  shift?: string;
}

export type CustomLayoutOverrides = Partial<
  Record<LayoutId, Record<string, CustomKeyMappingOverride>>
>;

export interface UserProfile {
  id: string;
  username: string;
  avatarColor: string;
  avatarDataUrl?: string | null;
  preferredLanguage: LanguageId;
  preferredLayout: LayoutId;
  currentLevel: DifficultyLevel;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  userId: string;
  theme: ThemeMode;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  fontSizePx: number;
  practiceDifficulty: DifficultyLevel;
  defaultTestDurationSec: number;
  show3DHandsInLessons: boolean;
  customLayoutMappings: CustomLayoutOverrides;
}

export interface Lesson {
  id: string;
  languageId: LanguageId;
  layoutId?: LayoutId;
  level: DifficultyLevel;
  orderIndex: number;
  title: string;
  category: string;
  instructions: string;
  targetText: string;
  targetWpm: number;
  targetAccuracy: number;
}

export interface LessonProgress {
  id: string;
  userId: string;
  lessonId: string;
  completed: boolean;
  bestWpm: number;
  bestAccuracy: number;
  attempts: number;
  totalTimeSec: number;
  lastPracticedAt: string;
}

export interface TypingTestResult {
  id: string;
  userId: string;
  languageId: LanguageId;
  layoutId: LayoutId;
  durationSec: number;
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalWords: number;
  createdAt: string;
}

export interface TypingErrorRecord {
  id: string;
  userId: string;
  languageId: LanguageId;
  expectedChar: string;
  actualChar: string;
  count: number;
  updatedAt: string;
}

export type GameId =
  | 'word-challenge'
  | 'falling-words'
  | 'speed-challenge'
  | 'accuracy-challenge'
  | 'sentence-challenge'
  | 'timed-challenge';

export interface GameScore {
  id: string;
  userId: string;
  gameId: GameId;
  languageId: LanguageId;
  difficulty: DifficultyLevel;
  score: number;
  wpm: number;
  accuracy: number;
  createdAt: string;
}

export interface PracticeSession {
  id: string;
  userId: string;
  languageId: LanguageId;
  layoutId: LayoutId;
  sessionType: 'lesson' | 'practice' | 'test' | 'game';
  durationSec: number;
  wordsTyped: number;
  wpm: number;
  accuracy: number;
  createdAt: string;
}

export interface Achievement {
  id: string;
  userId: string;
  code: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface Certificate {
  id: string;
  certificateNumber: string;
  userId: string;
  studentName: string;
  languageId: LanguageId;
  courseLevel: DifficultyLevel;
  wpm: number;
  accuracy: number;
  issuedAt: string;
}

export interface DashboardSummary {
  totalPracticeTimeSec: number;
  totalWordsTyped: number;
  averageWpm: number;
  bestWpm: number;
  averageAccuracy: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  dailyActivity: Array<{
    date: string;
    minutes: number;
    words: number;
    avgWpm: number;
  }>;
  recentTests: TypingTestResult[];
  recentSessions: PracticeSession[];
}

export interface DatabaseBackupPayload {
  version: number;
  exportedAt: string;
  sqliteBase64?: string;
  data: {
    users: UserProfile[];
    userSettings: UserSettings[];
    lessonProgress: LessonProgress[];
    typingTests: TypingTestResult[];
    typingErrors: TypingErrorRecord[];
    gameScores: GameScore[];
    practiceSessions: PracticeSession[];
    achievements: Achievement[];
    certificates: Certificate[];
  };
}
