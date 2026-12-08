import type { Database } from 'sql.js';
import { KEYBOARD_LAYOUTS, LANGUAGES } from '../keyboard-layouts/languages';
import { LESSONS } from '../lesson-engine/lessons';
import {
  Achievement,
  Certificate,
  DashboardSummary,
  DatabaseBackupPayload,
  DifficultyLevel,
  GameId,
  GameScore,
  LanguageId,
  LayoutId,
  LessonProgress,
  PracticeSession,
  TypingErrorRecord,
  TypingTestResult,
  UserProfile,
  UserSettings,
} from '../shared/types';
import { SQL_MIGRATIONS } from './schema';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const DEFAULT_USER_ID = 'user_default_local';

export class SqliteRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
    this.db.run('PRAGMA foreign_keys = ON;');
    this.runMigrations();
    this.seedReferenceData();
  }

  private runMigrations(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );
    `);

    const appliedRows = this.queryAll<{ version: number }>(
      'SELECT version FROM schema_migrations'
    );
    const applied = new Set(appliedRows.map((r) => r.version));

    for (const migration of SQL_MIGRATIONS) {
      if (!applied.has(migration.version)) {
        this.db.run(migration.sql);
        this.db.run(
          'INSERT OR IGNORE INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
          [migration.version, migration.name, new Date().toISOString()]
        );
      }
    }
  }

  private seedReferenceData(): void {
    for (const lang of Object.values(LANGUAGES)) {
      this.db.run(
        `INSERT OR REPLACE INTO languages (id, name, native_name, direction, default_layout_id)
         VALUES (?, ?, ?, ?, ?)`,
        [lang.id, lang.name, lang.nativeName, lang.direction, lang.defaultLayoutId]
      );
    }

    for (const layout of Object.values(KEYBOARD_LAYOUTS)) {
      this.db.run(
        `INSERT OR REPLACE INTO keyboard_layouts (id, language_id, name, description, is_phonetic)
         VALUES (?, ?, ?, ?, ?)`,
        [
          layout.id,
          layout.languageId,
          layout.name,
          layout.description,
          layout.isPhonetic ? 1 : 0,
        ]
      );
    }

    for (const lesson of LESSONS) {
      this.db.run(
        `INSERT OR REPLACE INTO lessons
          (id, language_id, layout_id, level, order_index, title, category, instructions, target_text, target_wpm, target_accuracy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          lesson.id,
          lesson.languageId,
          lesson.layoutId ?? null,
          lesson.level,
          lesson.orderIndex,
          lesson.title,
          lesson.category,
          lesson.instructions,
          lesson.targetText,
          lesson.targetWpm,
          lesson.targetAccuracy,
        ]
      );
    }

    const userCount = this.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM users');
    if (!userCount || userCount.cnt === 0) {
      const now = new Date().toISOString();
      this.db.run(
        `INSERT INTO users (id, username, avatar_color, preferred_language, preferred_layout, current_level, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [DEFAULT_USER_ID, 'Learner', '#0284c7', 'en', 'en-qwerty', 'beginner', now, now]
      );
      this.ensureSettingsRow(DEFAULT_USER_ID);
    }
  }

  private ensureSettingsRow(userId: string): void {
    this.db.run(
      `INSERT OR IGNORE INTO user_settings
        (user_id, theme, sound_enabled, animations_enabled, font_size_px, practice_difficulty, default_test_duration_sec, show_3d_hands_in_lessons, custom_layout_mappings_json)
       VALUES (?, 'light', 1, 1, 22, 'beginner', 60, 1, '{}')`,
      [userId]
    );
  }

  private queryAll<T extends Record<string, unknown>>(
    sql: string,
    params: (string | number | null)[] = []
  ): T[] {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    stmt.free();
    return rows;
  }

  private queryOne<T extends Record<string, unknown>>(
    sql: string,
    params: (string | number | null)[] = []
  ): T | null {
    const rows = this.queryAll<T>(sql, params);
    return rows[0] ?? null;
  }

  public exportBinary(): Uint8Array {
    return this.db.export();
  }

  // =========================================================================
  // USERS & SETTINGS
  // =========================================================================
  public listUsers(): UserProfile[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM users ORDER BY created_at ASC'
    );
    return rows.map((r) => ({
      id: String(r.id),
      username: String(r.username),
      avatarColor: String(r.avatar_color),
      avatarDataUrl: r.avatar_data_url ? String(r.avatar_data_url) : null,
      preferredLanguage: String(r.preferred_language) as LanguageId,
      preferredLayout: String(r.preferred_layout) as LayoutId,
      currentLevel: String(r.current_level) as DifficultyLevel,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  public createUser(input: {
    username: string;
    avatarColor?: string;
    avatarDataUrl?: string | null;
    preferredLanguage?: LanguageId;
    preferredLayout?: LayoutId;
  }): UserProfile {
    const cleanName = input.username.trim();
    if (!cleanName) {
      throw new Error('Username cannot be empty.');
    }
    const id = makeId('user');
    const now = new Date().toISOString();
    const lang = input.preferredLanguage ?? 'en';
    const layout = input.preferredLayout ?? LANGUAGES[lang].defaultLayoutId;
    const color = input.avatarColor ?? '#0284c7';

    this.db.run(
      `INSERT INTO users (id, username, avatar_color, avatar_data_url, preferred_language, preferred_layout, current_level, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'beginner', ?, ?)`,
      [id, cleanName, color, input.avatarDataUrl ?? null, lang, layout, now, now]
    );
    this.ensureSettingsRow(id);

    return {
      id,
      username: cleanName,
      avatarColor: color,
      avatarDataUrl: input.avatarDataUrl ?? null,
      preferredLanguage: lang,
      preferredLayout: layout,
      currentLevel: 'beginner',
      createdAt: now,
      updatedAt: now,
    };
  }

  public updateUser(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
        'username' | 'avatarColor' | 'avatarDataUrl' | 'preferredLanguage' | 'preferredLayout' | 'currentLevel'
      >
    >
  ): UserProfile {
    const users = this.listUsers();
    const existing = users.find((u) => u.id === userId);
    if (!existing) throw new Error('User profile not found.');

    const username = patch.username !== undefined ? patch.username.trim() : existing.username;
    if (!username) throw new Error('Username cannot be empty.');

    const next: UserProfile = {
      ...existing,
      ...patch,
      username,
      updatedAt: new Date().toISOString(),
    };

    this.db.run(
      `UPDATE users SET username = ?, avatar_color = ?, avatar_data_url = ?, preferred_language = ?, preferred_layout = ?, current_level = ?, updated_at = ?
       WHERE id = ?`,
      [
        next.username,
        next.avatarColor,
        next.avatarDataUrl ?? null,
        next.preferredLanguage,
        next.preferredLayout,
        next.currentLevel,
        next.updatedAt,
        userId,
      ]
    );
    return next;
  }

  public deleteUser(userId: string): void {
    const users = this.listUsers();
    if (users.length <= 1) {
      throw new Error('At least one local user profile must remain.');
    }
    this.db.run('DELETE FROM users WHERE id = ?', [userId]);
  }

  public getUserSettings(userId: string): UserSettings {
    this.ensureSettingsRow(userId);
    const row = this.queryOne<Record<string, unknown>>(
      'SELECT * FROM user_settings WHERE user_id = ?',
      [userId]
    );
    let customMappings = {};
    try {
      customMappings = JSON.parse(String(row?.custom_layout_mappings_json || '{}'));
    } catch {
      customMappings = {};
    }
    return {
      userId,
      theme: row?.theme === 'dark' ? 'dark' : 'light',
      soundEnabled: Number(row?.sound_enabled ?? 1) === 1,
      animationsEnabled: Number(row?.animations_enabled ?? 1) === 1,
      fontSizePx: Number(row?.font_size_px ?? 22),
      practiceDifficulty: (String(row?.practice_difficulty ?? 'beginner') as DifficultyLevel),
      defaultTestDurationSec: Number(row?.default_test_duration_sec ?? 60),
      show3DHandsInLessons: Number(row?.show_3d_hands_in_lessons ?? 1) === 1,
      customLayoutMappings: customMappings,
    };
  }

  public updateUserSettings(userId: string, patch: Partial<UserSettings>): UserSettings {
    const current = this.getUserSettings(userId);
    const next: UserSettings = { ...current, ...patch, userId };
    this.db.run(
      `INSERT OR REPLACE INTO user_settings
        (user_id, theme, sound_enabled, animations_enabled, font_size_px, practice_difficulty, default_test_duration_sec, show_3d_hands_in_lessons, custom_layout_mappings_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        next.theme,
        next.soundEnabled ? 1 : 0,
        next.animationsEnabled ? 1 : 0,
        next.fontSizePx,
        next.practiceDifficulty,
        next.defaultTestDurationSec,
        next.show3DHandsInLessons ? 1 : 0,
        JSON.stringify(next.customLayoutMappings ?? {}),
      ]
    );
    return next;
  }

  // =========================================================================
  // LESSON PROGRESS & SESSIONS
  // =========================================================================
  public listLessonProgress(userId: string): LessonProgress[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM lesson_progress WHERE user_id = ?',
      [userId]
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      lessonId: String(r.lesson_id),
      completed: Number(r.completed) === 1,
      bestWpm: Number(r.best_wpm),
      bestAccuracy: Number(r.best_accuracy),
      attempts: Number(r.attempts),
      totalTimeSec: Number(r.total_time_sec),
      lastPracticedAt: String(r.last_practiced_at),
    }));
  }

  public saveLessonAttempt(input: {
    userId: string;
    lessonId: string;
    languageId: LanguageId;
    layoutId: LayoutId;
    wpm: number;
    accuracy: number;
    durationSec: number;
    wordsTyped: number;
    completed: boolean;
    errors?: Array<{ expected: string; actual: string }>;
  }): LessonProgress {
    const now = new Date().toISOString();
    const existing = this.queryOne<Record<string, unknown>>(
      'SELECT * FROM lesson_progress WHERE user_id = ? AND lesson_id = ?',
      [input.userId, input.lessonId]
    );

    const id = existing ? String(existing.id) : makeId('lp');
    const completed = (existing && Number(existing.completed) === 1) || input.completed;
    const bestWpm = Math.max(existing ? Number(existing.best_wpm) : 0, Math.round(input.wpm));
    const bestAccuracy = Math.max(
      existing ? Number(existing.best_accuracy) : 0,
      Math.round(input.accuracy * 10) / 10
    );
    const attempts = (existing ? Number(existing.attempts) : 0) + 1;
    const totalTimeSec = (existing ? Number(existing.total_time_sec) : 0) + Math.max(1, Math.round(input.durationSec));

    this.db.run(
      `INSERT OR REPLACE INTO lesson_progress
        (id, user_id, lesson_id, completed, best_wpm, best_accuracy, attempts, total_time_sec, last_practiced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, input.userId, input.lessonId, completed ? 1 : 0, bestWpm, bestAccuracy, attempts, totalTimeSec, now]
    );

    this.recordPracticeSession({
      userId: input.userId,
      languageId: input.languageId,
      layoutId: input.layoutId,
      sessionType: 'lesson',
      durationSec: input.durationSec,
      wordsTyped: input.wordsTyped,
      wpm: input.wpm,
      accuracy: input.accuracy,
    });

    if (input.errors?.length) {
      this.recordTypingErrors(input.userId, input.languageId, input.errors);
    }

    this.evaluateAchievements(input.userId);

    return {
      id,
      userId: input.userId,
      lessonId: input.lessonId,
      completed,
      bestWpm,
      bestAccuracy,
      attempts,
      totalTimeSec,
      lastPracticedAt: now,
    };
  }

  public recordPracticeSession(input: Omit<PracticeSession, 'id' | 'createdAt'>): PracticeSession {
    const id = makeId('ps');
    const now = new Date().toISOString();
    this.db.run(
      `INSERT INTO practice_sessions (id, user_id, language_id, layout_id, session_type, duration_sec, words_typed, wpm, accuracy, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.userId,
        input.languageId,
        input.layoutId,
        input.sessionType,
        Math.max(1, Math.round(input.durationSec)),
        Math.max(0, Math.round(input.wordsTyped)),
        Math.max(0, Math.round(input.wpm)),
        Math.round(input.accuracy * 10) / 10,
        now,
      ]
    );
    return { ...input, id, createdAt: now };
  }

  public recordTypingErrors(
    userId: string,
    languageId: LanguageId,
    errors: Array<{ expected: string; actual: string }>
  ): void {
    const now = new Date().toISOString();
    for (const err of errors) {
      if (!err.expected) continue;
      const existing = this.queryOne<Record<string, unknown>>(
        `SELECT id, count FROM typing_errors
         WHERE user_id = ? AND language_id = ? AND expected_char = ? AND actual_char = ?`,
        [userId, languageId, err.expected, err.actual || '?']
      );
      if (existing) {
        this.db.run(
          'UPDATE typing_errors SET count = ?, updated_at = ? WHERE id = ?',
          [Number(existing.count) + 1, now, String(existing.id)]
        );
      } else {
        this.db.run(
          `INSERT INTO typing_errors (id, user_id, language_id, expected_char, actual_char, count, updated_at)
           VALUES (?, ?, ?, ?, ?, 1, ?)`,
          [makeId('err'), userId, languageId, err.expected, err.actual || '?', now]
        );
      }
    }
  }

  public listTypingErrors(userId: string, languageId?: LanguageId): TypingErrorRecord[] {
    const rows = languageId
      ? this.queryAll<Record<string, unknown>>(
          'SELECT * FROM typing_errors WHERE user_id = ? AND language_id = ? ORDER BY count DESC LIMIT 25',
          [userId, languageId]
        )
      : this.queryAll<Record<string, unknown>>(
          'SELECT * FROM typing_errors WHERE user_id = ? ORDER BY count DESC LIMIT 25',
          [userId]
        );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      languageId: String(r.language_id) as LanguageId,
      expectedChar: String(r.expected_char),
      actualChar: String(r.actual_char),
      count: Number(r.count),
      updatedAt: String(r.updated_at),
    }));
  }

  // =========================================================================
  // TYPING TESTS
  // =========================================================================
  public saveTypingTest(input: Omit<TypingTestResult, 'id' | 'createdAt'>): TypingTestResult {
    const id = makeId('test');
    const now = new Date().toISOString();
    this.db.run(
      `INSERT INTO typing_tests
        (id, user_id, language_id, layout_id, duration_sec, gross_wpm, net_wpm, accuracy, correct_chars, incorrect_chars, total_words, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.userId,
        input.languageId,
        input.layoutId,
        input.durationSec,
        Math.round(input.grossWpm),
        Math.round(input.netWpm),
        Math.round(input.accuracy * 10) / 10,
        input.correctChars,
        input.incorrectChars,
        input.totalWords,
        now,
      ]
    );

    this.recordPracticeSession({
      userId: input.userId,
      languageId: input.languageId,
      layoutId: input.layoutId,
      sessionType: 'test',
      durationSec: input.durationSec,
      wordsTyped: input.totalWords,
      wpm: input.netWpm,
      accuracy: input.accuracy,
    });

    this.evaluateAchievements(input.userId);
    return { ...input, id, createdAt: now };
  }

  public listTypingTests(userId: string): TypingTestResult[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM typing_tests WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      languageId: String(r.language_id) as LanguageId,
      layoutId: String(r.layout_id) as LayoutId,
      durationSec: Number(r.duration_sec),
      grossWpm: Number(r.gross_wpm),
      netWpm: Number(r.net_wpm),
      accuracy: Number(r.accuracy),
      correctChars: Number(r.correct_chars),
      incorrectChars: Number(r.incorrect_chars),
      totalWords: Number(r.total_words),
      createdAt: String(r.created_at),
    }));
  }

  // =========================================================================
  // GAME SCORES
  // =========================================================================
  public saveGameScore(input: Omit<GameScore, 'id' | 'createdAt'>): GameScore {
    const id = makeId('game');
    const now = new Date().toISOString();
    this.db.run(
      `INSERT INTO game_scores (id, user_id, game_id, language_id, difficulty, score, wpm, accuracy, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.userId,
        input.gameId,
        input.languageId,
        input.difficulty,
        Math.round(input.score),
        Math.round(input.wpm),
        Math.round(input.accuracy * 10) / 10,
        now,
      ]
    );

    this.recordPracticeSession({
      userId: input.userId,
      languageId: input.languageId,
      layoutId: LANGUAGES[input.languageId].defaultLayoutId,
      sessionType: 'game',
      durationSec: 30,
      wordsTyped: Math.max(1, Math.round(input.wpm / 2)),
      wpm: input.wpm,
      accuracy: input.accuracy,
    });

    this.evaluateAchievements(input.userId);
    return { ...input, id, createdAt: now };
  }

  public listGameScores(userId: string): GameScore[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM game_scores WHERE user_id = ? ORDER BY score DESC, created_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      gameId: String(r.game_id) as GameId,
      languageId: String(r.language_id) as LanguageId,
      difficulty: String(r.difficulty) as DifficultyLevel,
      score: Number(r.score),
      wpm: Number(r.wpm),
      accuracy: Number(r.accuracy),
      createdAt: String(r.created_at),
    }));
  }

  public listPracticeSessions(userId: string): PracticeSession[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM practice_sessions WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      languageId: String(r.language_id) as LanguageId,
      layoutId: String(r.layout_id) as LayoutId,
      sessionType: String(r.session_type) as PracticeSession['sessionType'],
      durationSec: Number(r.duration_sec),
      wordsTyped: Number(r.words_typed),
      wpm: Number(r.wpm),
      accuracy: Number(r.accuracy),
      createdAt: String(r.created_at),
    }));
  }

  // =========================================================================
  // ACHIEVEMENTS & CERTIFICATES
  // =========================================================================
  public listAchievements(userId: string): Achievement[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      code: String(r.code),
      title: String(r.title),
      description: String(r.description),
      unlockedAt: String(r.unlocked_at),
    }));
  }

  private evaluateAchievements(userId: string): void {
    const progress = this.listLessonProgress(userId);
    const tests = this.listTypingTests(userId);
    const completedCount = progress.filter((p) => p.completed).length;
    const bestWpm = Math.max(
      0,
      ...progress.map((p) => p.bestWpm),
      ...tests.map((t) => t.netWpm)
    );
    const highAcc = tests.some((t) => t.accuracy >= 98) || progress.some((p) => p.bestAccuracy >= 98);

    const candidates: Array<{ cond: boolean; code: string; title: string; desc: string }> = [
      {
        cond: completedCount >= 1,
        code: 'FIRST_LESSON',
        title: 'First Milestone',
        desc: 'Completed your first guided typing lesson.',
      },
      {
        cond: completedCount >= 5,
        code: 'FIVE_LESSONS',
        title: 'Consistent Learner',
        desc: 'Completed 5 structured typing lessons.',
      },
      {
        cond: bestWpm >= 40,
        code: 'SPEED_40',
        title: '40 WPM Club',
        desc: 'Reached 40 net WPM in a lesson or speed test.',
      },
      {
        cond: highAcc,
        code: 'PRECISION_98',
        title: 'Precision Typist',
        desc: 'Achieved 98% or higher accuracy.',
      },
    ];

    const now = new Date().toISOString();
    for (const c of candidates) {
      if (c.cond) {
        this.db.run(
          `INSERT OR IGNORE INTO achievements (id, user_id, code, title, description, unlocked_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [makeId('ach'), userId, c.code, c.title, c.desc, now]
        );
      }
    }
  }

  public listCertificates(userId: string): Certificate[] {
    const rows = this.queryAll<Record<string, unknown>>(
      'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      id: String(r.id),
      certificateNumber: String(r.certificate_number),
      userId: String(r.user_id),
      studentName: String(r.student_name),
      languageId: String(r.language_id) as LanguageId,
      courseLevel: String(r.course_level) as DifficultyLevel,
      wpm: Number(r.wpm),
      accuracy: Number(r.accuracy),
      issuedAt: String(r.issued_at),
    }));
  }

  public issueCertificate(input: {
    userId: string;
    studentName: string;
    languageId: LanguageId;
    courseLevel: DifficultyLevel;
    wpm: number;
    accuracy: number;
  }): Certificate {
    const id = makeId('cert');
    const now = new Date().toISOString();
    const certNo = `TMP-${input.languageId.toUpperCase()}-${new Date()
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    this.db.run(
      `INSERT INTO certificates (id, certificate_number, user_id, student_name, language_id, course_level, wpm, accuracy, issued_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        certNo,
        input.userId,
        input.studentName.trim() || 'Learner',
        input.languageId,
        input.courseLevel,
        Math.round(input.wpm),
        Math.round(input.accuracy * 10) / 10,
        now,
      ]
    );

    return {
      id,
      certificateNumber: certNo,
      userId: input.userId,
      studentName: input.studentName.trim() || 'Learner',
      languageId: input.languageId,
      courseLevel: input.courseLevel,
      wpm: Math.round(input.wpm),
      accuracy: Math.round(input.accuracy * 10) / 10,
      issuedAt: now,
    };
  }

  // =========================================================================
  // DASHBOARD SUMMARY
  // =========================================================================
  public getDashboardSummary(userId: string): DashboardSummary {
    const sessions = this.listPracticeSessions(userId);
    const tests = this.listTypingTests(userId);
    const progress = this.listLessonProgress(userId);

    const totalPracticeTimeSec = sessions.reduce((s, x) => s + x.durationSec, 0);
    const totalWordsTyped = sessions.reduce((s, x) => s + x.wordsTyped, 0);
    const averageWpm =
      sessions.length > 0
        ? Math.round(sessions.reduce((s, x) => s + x.wpm, 0) / sessions.length)
        : 0;
    const bestWpm = Math.max(0, ...sessions.map((s) => s.wpm), ...tests.map((t) => t.netWpm));
    const averageAccuracy =
      sessions.length > 0
        ? Math.round((sessions.reduce((s, x) => s + x.accuracy, 0) / sessions.length) * 10) / 10
        : 0;
    const completedLessonsCount = progress.filter((p) => p.completed).length;

    // Build last 7 days activity buckets from real sessions
    const today = new Date();
    const dailyMap = new Map<string, { sec: number; words: number; wpmSum: number; count: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { sec: 0, words: 0, wpmSum: 0, count: 0 });
    }

    for (const s of sessions) {
      const dateKey = s.createdAt.slice(0, 10);
      const bucket = dailyMap.get(dateKey);
      if (bucket) {
        bucket.sec += s.durationSec;
        bucket.words += s.wordsTyped;
        bucket.wpmSum += s.wpm;
        bucket.count += 1;
      }
    }

    const dailyActivity = Array.from(dailyMap.entries()).map(([date, b]) => ({
      date,
      minutes: Math.round((b.sec / 60) * 10) / 10,
      words: b.words,
      avgWpm: b.count > 0 ? Math.round(b.wpmSum / b.count) : 0,
    }));

    return {
      totalPracticeTimeSec,
      totalWordsTyped,
      averageWpm,
      bestWpm,
      averageAccuracy,
      completedLessonsCount,
      totalLessonsCount: LESSONS.length,
      dailyActivity,
      recentTests: tests.slice(0, 5),
      recentSessions: sessions.slice(0, 8),
    };
  }

  // =========================================================================
  // BACKUP, RESTORE, RESET
  // =========================================================================
  public exportBackup(): DatabaseBackupPayload {
    const users = this.listUsers();
    const userSettings = users.map((u) => this.getUserSettings(u.id));
    const lessonProgress = users.flatMap((u) => this.listLessonProgress(u.id));
    const typingTests = users.flatMap((u) => this.listTypingTests(u.id));
    const typingErrors = users.flatMap((u) => this.listTypingErrors(u.id));
    const gameScores = users.flatMap((u) => this.listGameScores(u.id));
    const practiceSessions = users.flatMap((u) => this.listPracticeSessions(u.id));
    const achievements = users.flatMap((u) => this.listAchievements(u.id));
    const certificates = users.flatMap((u) => this.listCertificates(u.id));

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        users,
        userSettings,
        lessonProgress,
        typingTests,
        typingErrors,
        gameScores,
        practiceSessions,
        achievements,
        certificates,
      },
    };
  }

  public restoreBackup(payload: DatabaseBackupPayload): void {
    if (!payload || !payload.data || !Array.isArray(payload.data.users) || payload.data.users.length === 0) {
      throw new Error('Invalid backup file: missing user records.');
    }

    this.db.run('BEGIN TRANSACTION;');
    try {
      this.db.run('DELETE FROM certificates;');
      this.db.run('DELETE FROM achievements;');
      this.db.run('DELETE FROM practice_sessions;');
      this.db.run('DELETE FROM game_scores;');
      this.db.run('DELETE FROM typing_errors;');
      this.db.run('DELETE FROM typing_tests;');
      this.db.run('DELETE FROM lesson_progress;');
      this.db.run('DELETE FROM user_settings;');
      this.db.run('DELETE FROM users;');

      for (const u of payload.data.users) {
        this.db.run(
          `INSERT INTO users (id, username, avatar_color, avatar_data_url, preferred_language, preferred_layout, current_level, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            u.id,
            u.username,
            u.avatarColor,
            u.avatarDataUrl ?? null,
            u.preferredLanguage,
            u.preferredLayout,
            u.currentLevel,
            u.createdAt,
            u.updatedAt,
          ]
        );
      }

      for (const s of payload.data.userSettings ?? []) {
        this.db.run(
          `INSERT OR REPLACE INTO user_settings
            (user_id, theme, sound_enabled, animations_enabled, font_size_px, practice_difficulty, default_test_duration_sec, show_3d_hands_in_lessons, custom_layout_mappings_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.userId,
            s.theme,
            s.soundEnabled ? 1 : 0,
            s.animationsEnabled ? 1 : 0,
            s.fontSizePx,
            s.practiceDifficulty,
            s.defaultTestDurationSec,
            s.show3DHandsInLessons ? 1 : 0,
            JSON.stringify(s.customLayoutMappings ?? {}),
          ]
        );
      }

      for (const lp of payload.data.lessonProgress ?? []) {
        this.db.run(
          `INSERT INTO lesson_progress (id, user_id, lesson_id, completed, best_wpm, best_accuracy, attempts, total_time_sec, last_practiced_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            lp.id,
            lp.userId,
            lp.lessonId,
            lp.completed ? 1 : 0,
            lp.bestWpm,
            lp.bestAccuracy,
            lp.attempts,
            lp.totalTimeSec,
            lp.lastPracticedAt,
          ]
        );
      }

      for (const t of payload.data.typingTests ?? []) {
        this.db.run(
          `INSERT INTO typing_tests (id, user_id, language_id, layout_id, duration_sec, gross_wpm, net_wpm, accuracy, correct_chars, incorrect_chars, total_words, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            t.id,
            t.userId,
            t.languageId,
            t.layoutId,
            t.durationSec,
            t.grossWpm,
            t.netWpm,
            t.accuracy,
            t.correctChars,
            t.incorrectChars,
            t.totalWords,
            t.createdAt,
          ]
        );
      }

      for (const e of payload.data.typingErrors ?? []) {
        this.db.run(
          `INSERT INTO typing_errors (id, user_id, language_id, expected_char, actual_char, count, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [e.id, e.userId, e.languageId, e.expectedChar, e.actualChar, e.count, e.updatedAt]
        );
      }

      for (const g of payload.data.gameScores ?? []) {
        this.db.run(
          `INSERT INTO game_scores (id, user_id, game_id, language_id, difficulty, score, wpm, accuracy, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [g.id, g.userId, g.gameId, g.languageId, g.difficulty, g.score, g.wpm, g.accuracy, g.createdAt]
        );
      }

      for (const p of payload.data.practiceSessions ?? []) {
        this.db.run(
          `INSERT INTO practice_sessions (id, user_id, language_id, layout_id, session_type, duration_sec, words_typed, wpm, accuracy, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [p.id, p.userId, p.languageId, p.layoutId, p.sessionType, p.durationSec, p.wordsTyped, p.wpm, p.accuracy, p.createdAt]
        );
      }

      for (const a of payload.data.achievements ?? []) {
        this.db.run(
          `INSERT INTO achievements (id, user_id, code, title, description, unlocked_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [a.id, a.userId, a.code, a.title, a.description, a.unlockedAt]
        );
      }

      for (const c of payload.data.certificates ?? []) {
        this.db.run(
          `INSERT INTO certificates (id, certificate_number, user_id, student_name, language_id, course_level, wpm, accuracy, issued_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [c.id, c.certificateNumber, c.userId, c.studentName, c.languageId, c.courseLevel, c.wpm, c.accuracy, c.issuedAt]
        );
      }

      this.db.run('COMMIT;');
    } catch (err) {
      this.db.run('ROLLBACK;');
      throw err;
    }
  }

  public resetUserProgress(userId: string): void {
    this.db.run('DELETE FROM lesson_progress WHERE user_id = ?', [userId]);
    this.db.run('DELETE FROM typing_tests WHERE user_id = ?', [userId]);
    this.db.run('DELETE FROM typing_errors WHERE user_id = ?', [userId]);
    this.db.run('DELETE FROM game_scores WHERE user_id = ?', [userId]);
    this.db.run('DELETE FROM practice_sessions WHERE user_id = ?', [userId]);
    this.db.run('DELETE FROM achievements WHERE user_id = ?', [userId]);
    this.db.run('DELETE FROM certificates WHERE user_id = ?', [userId]);
  }
}
