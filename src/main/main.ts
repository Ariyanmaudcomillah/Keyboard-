import { app, BrowserWindow, ipcMain, session } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import initSqlJs from 'sql.js';
import { SqliteRepository } from '../database/sqliteRepository';

let mainWindow: BrowserWindow | null = null;
let repo: SqliteRepository | null = null;
let dbFilePath = '';

function persistDb(): void {
  if (!repo || !dbFilePath) return;
  const bytes = repo.exportBinary();
  const tmpPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(bytes));
  fs.renameSync(tmpPath, dbFilePath);
}

async function initDatabase(): Promise<void> {
  const userDataDir = app.getPath('userData');
  fs.mkdirSync(userDataDir, { recursive: true });
  dbFilePath = path.join(userDataDir, 'typing-master-pro.sqlite');

  const wasmCandidates = [
    path.join(process.resourcesPath || '', 'sql-wasm.wasm'),
    path.join(__dirname, '..', 'public', 'sql-wasm.wasm'),
    path.join(app.getAppPath(), 'public', 'sql-wasm.wasm'),
    path.join(app.getAppPath(), 'dist', 'sql-wasm.wasm'),
  ];
  const wasmPath = wasmCandidates.find((p) => p && fs.existsSync(p));

  const SQL = await initSqlJs(
    wasmPath
      ? {
          locateFile: () => wasmPath,
        }
      : undefined
  );

  const existing = fs.existsSync(dbFilePath) ? fs.readFileSync(dbFilePath) : null;
  const db = existing ? new SQL.Database(existing) : new SQL.Database();
  repo = new SqliteRepository(db);
  if (!existing) {
    persistDb();
  }
}

function assertRepo(): SqliteRepository {
  if (!repo) {
    throw new Error('Local SQLite database is not initialized.');
  }
  return repo;
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:getMeta', () => ({
    platform: process.platform,
    appVersion: app.getVersion(),
  }));

  ipcMain.handle('db:listUsers', () => assertRepo().listUsers());

  ipcMain.handle('db:createUser', (_e, input) => {
    if (!input || typeof input.username !== 'string') {
      throw new Error('Invalid user profile input.');
    }
    const created = assertRepo().createUser(input);
    persistDb();
    return created;
  });

  ipcMain.handle('db:updateUser', (_e, userId: string, patch) => {
    if (typeof userId !== 'string' || !patch || typeof patch !== 'object') {
      throw new Error('Invalid user update parameters.');
    }
    const updated = assertRepo().updateUser(userId, patch);
    persistDb();
    return updated;
  });

  ipcMain.handle('db:deleteUser', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    assertRepo().deleteUser(userId);
    persistDb();
  });

  ipcMain.handle('db:getUserSettings', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().getUserSettings(userId);
  });

  ipcMain.handle('db:updateUserSettings', (_e, userId: string, patch) => {
    if (typeof userId !== 'string' || !patch || typeof patch !== 'object') {
      throw new Error('Invalid settings update.');
    }
    const updated = assertRepo().updateUserSettings(userId, patch);
    persistDb();
    return updated;
  });

  ipcMain.handle('db:listLessonProgress', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listLessonProgress(userId);
  });

  ipcMain.handle('db:saveLessonAttempt', (_e, input) => {
    if (!input || typeof input.userId !== 'string' || typeof input.lessonId !== 'string') {
      throw new Error('Invalid lesson attempt payload.');
    }
    const saved = assertRepo().saveLessonAttempt(input);
    persistDb();
    return saved;
  });

  ipcMain.handle('db:recordPracticeSession', (_e, input) => {
    if (!input || typeof input.userId !== 'string') {
      throw new Error('Invalid practice session payload.');
    }
    const saved = assertRepo().recordPracticeSession(input);
    persistDb();
    return saved;
  });

  ipcMain.handle('db:listPracticeSessions', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listPracticeSessions(userId);
  });

  ipcMain.handle('db:saveTypingTest', (_e, input) => {
    if (!input || typeof input.userId !== 'string') {
      throw new Error('Invalid typing test payload.');
    }
    const saved = assertRepo().saveTypingTest(input);
    persistDb();
    return saved;
  });

  ipcMain.handle('db:listTypingTests', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listTypingTests(userId);
  });

  ipcMain.handle('db:listTypingErrors', (_e, userId: string, languageId?: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listTypingErrors(userId, languageId as never);
  });

  ipcMain.handle('db:saveGameScore', (_e, input) => {
    if (!input || typeof input.userId !== 'string') {
      throw new Error('Invalid game score payload.');
    }
    const saved = assertRepo().saveGameScore(input);
    persistDb();
    return saved;
  });

  ipcMain.handle('db:listGameScores', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listGameScores(userId);
  });

  ipcMain.handle('db:listAchievements', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listAchievements(userId);
  });

  ipcMain.handle('db:listCertificates', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().listCertificates(userId);
  });

  ipcMain.handle('db:issueCertificate', (_e, input) => {
    if (!input || typeof input.userId !== 'string') {
      throw new Error('Invalid certificate input.');
    }
    const cert = assertRepo().issueCertificate(input);
    persistDb();
    return cert;
  });

  ipcMain.handle('db:getDashboardSummary', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    return assertRepo().getDashboardSummary(userId);
  });

  ipcMain.handle('db:exportBackup', () => assertRepo().exportBackup());

  ipcMain.handle('db:restoreBackup', (_e, payload) => {
    assertRepo().restoreBackup(payload);
    persistDb();
  });

  ipcMain.handle('db:resetUserProgress', (_e, userId: string) => {
    if (typeof userId !== 'string') throw new Error('Invalid userId.');
    assertRepo().resetUserProgress(userId);
    persistDb();
  });
}

function createMainWindow(): void {
  const preloadPath = path.join(__dirname, 'preload.cjs');

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1080,
    minHeight: 720,
    title: 'Typing Master Pro — Multilingual Offline Tutor',
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  // Block unexpected popups and external navigation to preserve offline security
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isDevLocal = url.startsWith('http://localhost:3000');
    const isFileLocal = url.startsWith('file://');
    if (!isDevLocal && !isFileLocal) {
      event.preventDefault();
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  // Deny unnecessary runtime permissions (camera, mic, geolocation, notifications)
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => {
    callback(false);
  });

  await initDatabase();
  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
  persistDb();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
