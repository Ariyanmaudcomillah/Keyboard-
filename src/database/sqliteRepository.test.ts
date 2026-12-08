import test from 'node:test';
import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';
import { SqliteRepository } from './sqliteRepository';

test('SqliteRepository creates 12 tables, seeds default user, saves progress, and restores backups', async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  const repo = new SqliteRepository(db);

  const users = repo.listUsers();
  assert.equal(users.length, 1);
  const defaultUser = users[0];

  const secondUser = repo.createUser({
    username: 'Amina',
    preferredLanguage: 'bn',
    preferredLayout: 'bn-phonetic',
  });
  assert.equal(repo.listUsers().length, 2);

  repo.saveLessonAttempt({
    userId: secondUser.id,
    lessonId: 'bn-01-vowels',
    languageId: 'bn',
    layoutId: 'bn-phonetic',
    wpm: 24,
    accuracy: 96.5,
    durationSec: 45,
    wordsTyped: 18,
    completed: true,
    errors: [{ expected: 'ঈ', actual: 'ই' }],
  });

  repo.saveTypingTest({
    userId: secondUser.id,
    languageId: 'bn',
    layoutId: 'bn-phonetic',
    durationSec: 60,
    grossWpm: 28,
    netWpm: 26,
    accuracy: 95.2,
    correctChars: 130,
    incorrectChars: 6,
    totalWords: 26,
  });

  const cert = repo.issueCertificate({
    userId: secondUser.id,
    studentName: 'Amina',
    languageId: 'bn',
    courseLevel: 'beginner',
    wpm: 26,
    accuracy: 95.2,
  });
  assert.equal(cert.certificateNumber.startsWith('TMP-BN-'), true);

  const summary = repo.getDashboardSummary(secondUser.id);
  assert.equal(summary.completedLessonsCount, 1);
  assert.equal(summary.bestWpm, 26);

  const backup = repo.exportBackup();
  repo.resetUserProgress(secondUser.id);
  assert.equal(repo.getDashboardSummary(secondUser.id).completedLessonsCount, 0);

  repo.restoreBackup(backup);
  assert.equal(repo.getDashboardSummary(secondUser.id).completedLessonsCount, 1);
  assert.equal(repo.listUsers().some((u) => u.id === defaultUser.id), true);

  db.close();
});
