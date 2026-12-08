export interface SqlMigration {
  version: number;
  name: string;
  sql: string;
}

export const SQL_MIGRATIONS: SqlMigration[] = [
  {
    version: 1,
    name: 'initial_schema_12_tables',
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        avatar_color TEXT NOT NULL DEFAULT '#0284c7',
        avatar_data_url TEXT,
        preferred_language TEXT NOT NULL DEFAULT 'en',
        preferred_layout TEXT NOT NULL DEFAULT 'en-qwerty',
        current_level TEXT NOT NULL DEFAULT 'beginner',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_settings (
        user_id TEXT PRIMARY KEY,
        theme TEXT NOT NULL DEFAULT 'light',
        sound_enabled INTEGER NOT NULL DEFAULT 1,
        animations_enabled INTEGER NOT NULL DEFAULT 1,
        font_size_px INTEGER NOT NULL DEFAULT 22,
        practice_difficulty TEXT NOT NULL DEFAULT 'beginner',
        default_test_duration_sec INTEGER NOT NULL DEFAULT 60,
        show_3d_hands_in_lessons INTEGER NOT NULL DEFAULT 1,
        custom_layout_mappings_json TEXT NOT NULL DEFAULT '{}',
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS languages (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        native_name TEXT NOT NULL,
        direction TEXT NOT NULL,
        default_layout_id TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS keyboard_layouts (
        id TEXT PRIMARY KEY,
        language_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        is_phonetic INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (language_id) REFERENCES languages(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS lessons (
        id TEXT PRIMARY KEY,
        language_id TEXT NOT NULL,
        layout_id TEXT,
        level TEXT NOT NULL,
        order_index INTEGER NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        instructions TEXT NOT NULL,
        target_text TEXT NOT NULL,
        target_wpm INTEGER NOT NULL,
        target_accuracy INTEGER NOT NULL,
        FOREIGN KEY (language_id) REFERENCES languages(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS lesson_progress (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        best_wpm INTEGER NOT NULL DEFAULT 0,
        best_accuracy REAL NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0,
        total_time_sec INTEGER NOT NULL DEFAULT 0,
        last_practiced_at TEXT NOT NULL,
        UNIQUE(user_id, lesson_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS typing_tests (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        language_id TEXT NOT NULL,
        layout_id TEXT NOT NULL,
        duration_sec INTEGER NOT NULL,
        gross_wpm INTEGER NOT NULL,
        net_wpm INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        correct_chars INTEGER NOT NULL,
        incorrect_chars INTEGER NOT NULL,
        total_words INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS typing_errors (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        language_id TEXT NOT NULL,
        expected_char TEXT NOT NULL,
        actual_char TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, language_id, expected_char, actual_char),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS game_scores (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        game_id TEXT NOT NULL,
        language_id TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        score INTEGER NOT NULL,
        wpm INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS practice_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        language_id TEXT NOT NULL,
        layout_id TEXT NOT NULL,
        session_type TEXT NOT NULL,
        duration_sec INTEGER NOT NULL,
        words_typed INTEGER NOT NULL,
        wpm INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS achievements (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        code TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        unlocked_at TEXT NOT NULL,
        UNIQUE(user_id, code),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS certificates (
        id TEXT PRIMARY KEY,
        certificate_number TEXT NOT NULL UNIQUE,
        user_id TEXT NOT NULL,
        student_name TEXT NOT NULL,
        language_id TEXT NOT NULL,
        course_level TEXT NOT NULL,
        wpm INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        issued_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON lesson_progress(user_id);
      CREATE INDEX IF NOT EXISTS idx_typing_tests_user ON typing_tests(user_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_practice_sessions_user ON practice_sessions(user_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_game_scores_user ON game_scores(user_id, game_id);
    `,
  },
];
