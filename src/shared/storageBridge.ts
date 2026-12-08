import initSqlJs from 'sql.js';
import { SqliteRepository } from '../database/sqliteRepository';
import {
  Achievement,
  Certificate,
  DashboardSummary,
  DatabaseBackupPayload,
  GameScore,
  LanguageId,
  LayoutId,
  LessonProgress,
  PracticeSession,
  TypingErrorRecord,
  TypingTestResult,
  UserProfile,
  UserSettings,
} from './types';

export interface StorageBridgeApi {
  isElectronDesktop: boolean;
  listUsers(): Promise<UserProfile[]>;
  createUser(input: {
    username: string;
    avatarColor?: string;
    avatarDataUrl?: string | null;
    preferredLanguage?: LanguageId;
    preferredLayout?: LayoutId;
  }): Promise<UserProfile>;
  updateUser(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
        'username' | 'avatarColor' | 'avatarDataUrl' | 'preferredLanguage' | 'preferredLayout' | 'currentLevel'
      >
    >
  ): Promise<UserProfile>;
  deleteUser(userId: string): Promise<void>;
  getUserSettings(userId: string): Promise<UserSettings>;
  updateUserSettings(userId: string, patch: Partial<UserSettings>): Promise<UserSettings>;
  listLessonProgress(userId: string): Promise<LessonProgress[]>;
  saveLessonAttempt(input: {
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
  }): Promise<LessonProgress>;
  recordPracticeSession(input: Omit<PracticeSession, 'id' | 'createdAt'>): Promise<PracticeSession>;
  listPracticeSessions(userId: string): Promise<PracticeSession[]>;
  saveTypingTest(input: Omit<TypingTestResult, 'id' | 'createdAt'>): Promise<TypingTestResult>;
  listTypingTests(userId: string): Promise<TypingTestResult[]>;
  listTypingErrors(userId: string, languageId?: LanguageId): Promise<TypingErrorRecord[]>;
  saveGameScore(input: Omit<GameScore, 'id' | 'createdAt'>): Promise<GameScore>;
  listGameScores(userId: string): Promise<GameScore[]>;
  listAchievements(userId: string): Promise<Achievement[]>;
  listCertificates(userId: string): Promise<Certificate[]>;
  issueCertificate(input: {
    userId: string;
    studentName: string;
    languageId: LanguageId;
    courseLevel: UserProfile['currentLevel'];
    wpm: number;
    accuracy: number;
  }): Promise<Certificate>;
  getDashboardSummary(userId: string): Promise<DashboardSummary>;
  exportBackup(): Promise<DatabaseBackupPayload>;
  restoreBackup(payload: DatabaseBackupPayload): Promise<void>;
  resetUserProgress(userId: string): Promise<void>;
}

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      platform: string;
      appVersion: string;
      db: Omit<StorageBridgeApi, 'isElectronDesktop'>;
    };
  }
}

const IDB_NAME = 'TypingMasterProOfflineDB';
const IDB_STORE = 'sqlite_files';
const IDB_KEY = 'main_sqlite_binary';

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadBinaryFromIdb(): Promise<Uint8Array | null> {
  try {
    const idb = await openIdb();
    return await new Promise((resolve) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => {
        const val = getReq.result;
        resolve(val ? new Uint8Array(val) : null);
      };
      getReq.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function saveBinaryToIdb(bytes: Uint8Array): Promise<void> {
  try {
    const idb = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const putReq = store.put(bytes, IDB_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  } catch {
    // Ignore IDB quota errors silently in restricted private tabs
  }
}

let browserRepoPromise: Promise<SqliteRepository> | null = null;

async function getBrowserRepo(): Promise<SqliteRepository> {
  if (!browserRepoPromise) {
    browserRepoPromise = (async () => {
      const SQL = await initSqlJs({
        locateFile: (file: string) => `./${file}`,
      });
      const saved = await loadBinaryFromIdb();
      const db = saved ? new SQL.Database(saved) : new SQL.Database();
      const repo = new SqliteRepository(db);
      if (!saved) {
        await saveBinaryToIdb(repo.exportBinary());
      }
      return repo;
    })();
  }
  return browserRepoPromise;
}

async function persistBrowserRepo(repo: SqliteRepository): Promise<void> {
  await saveBinaryToIdb(repo.exportBinary());
}

export const storageBridge: StorageBridgeApi = {
  get isElectronDesktop(): boolean {
    return Boolean(typeof window !== 'undefined' && window.electronAPI?.isElectron);
  },

  async listUsers() {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listUsers();
    const repo = await getBrowserRepo();
    return repo.listUsers();
  },

  async createUser(input) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.createUser(input);
    const repo = await getBrowserRepo();
    const user = repo.createUser(input);
    await persistBrowserRepo(repo);
    return user;
  },

  async updateUser(userId, patch) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.updateUser(userId, patch);
    const repo = await getBrowserRepo();
    const user = repo.updateUser(userId, patch);
    await persistBrowserRepo(repo);
    return user;
  },

  async deleteUser(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.deleteUser(userId);
    const repo = await getBrowserRepo();
    repo.deleteUser(userId);
    await persistBrowserRepo(repo);
  },

  async getUserSettings(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.getUserSettings(userId);
    const repo = await getBrowserRepo();
    return repo.getUserSettings(userId);
  },

  async updateUserSettings(userId, patch) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.updateUserSettings(userId, patch);
    const repo = await getBrowserRepo();
    const settings = repo.updateUserSettings(userId, patch);
    await persistBrowserRepo(repo);
    return settings;
  },

  async listLessonProgress(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listLessonProgress(userId);
    const repo = await getBrowserRepo();
    return repo.listLessonProgress(userId);
  },

  async saveLessonAttempt(input) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.saveLessonAttempt(input);
    const repo = await getBrowserRepo();
    const result = repo.saveLessonAttempt(input);
    await persistBrowserRepo(repo);
    return result;
  },

  async recordPracticeSession(input) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.recordPracticeSession(input);
    const repo = await getBrowserRepo();
    const result = repo.recordPracticeSession(input);
    await persistBrowserRepo(repo);
    return result;
  },

  async listPracticeSessions(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listPracticeSessions(userId);
    const repo = await getBrowserRepo();
    return repo.listPracticeSessions(userId);
  },

  async saveTypingTest(input) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.saveTypingTest(input);
    const repo = await getBrowserRepo();
    const result = repo.saveTypingTest(input);
    await persistBrowserRepo(repo);
    return result;
  },

  async listTypingTests(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listTypingTests(userId);
    const repo = await getBrowserRepo();
    return repo.listTypingTests(userId);
  },

  async listTypingErrors(userId, languageId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listTypingErrors(userId, languageId);
    const repo = await getBrowserRepo();
    return repo.listTypingErrors(userId, languageId);
  },

  async saveGameScore(input) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.saveGameScore(input);
    const repo = await getBrowserRepo();
    const result = repo.saveGameScore(input);
    await persistBrowserRepo(repo);
    return result;
  },

  async listGameScores(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listGameScores(userId);
    const repo = await getBrowserRepo();
    return repo.listGameScores(userId);
  },

  async listAchievements(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listAchievements(userId);
    const repo = await getBrowserRepo();
    return repo.listAchievements(userId);
  },

  async listCertificates(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.listCertificates(userId);
    const repo = await getBrowserRepo();
    return repo.listCertificates(userId);
  },

  async issueCertificate(input) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.issueCertificate(input);
    const repo = await getBrowserRepo();
    const cert = repo.issueCertificate(input);
    await persistBrowserRepo(repo);
    return cert;
  },

  async getDashboardSummary(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.getDashboardSummary(userId);
    const repo = await getBrowserRepo();
    return repo.getDashboardSummary(userId);
  },

  async exportBackup() {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.exportBackup();
    const repo = await getBrowserRepo();
    return repo.exportBackup();
  },

  async restoreBackup(payload) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.restoreBackup(payload);
    const repo = await getBrowserRepo();
    repo.restoreBackup(payload);
    await persistBrowserRepo(repo);
  },

  async resetUserProgress(userId) {
    if (window.electronAPI?.isElectron) return window.electronAPI.db.resetUserProgress(userId);
    const repo = await getBrowserRepo();
    repo.resetUserProgress(userId);
    await persistBrowserRepo(repo);
  },
};
