import React, { useCallback, useEffect, useState } from 'react';
import { TypingCompleteMetrics } from './components/TypingWorkspace';
import { LANGUAGES } from './keyboard-layouts/languages';
import { AppShell } from './layouts/AppShell';
import { AboutPage } from './pages/AboutPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { DashboardPage } from './pages/DashboardPage';
import { FingerGuide3DPage } from './pages/FingerGuide3DPage';
import { GamesPage } from './pages/GamesPage';
import { LessonsPage } from './pages/LessonsPage';
import { PracticePage } from './pages/PracticePage';
import { ProfilesPage } from './pages/ProfilesPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { TypingTestPage } from './pages/TypingTestPage';
import { VirtualKeyboardPage } from './pages/VirtualKeyboardPage';
import { storageBridge } from './shared/storageBridge';
import {
  Achievement,
  Certificate,
  CustomLayoutOverrides,
  DashboardSummary,
  DatabaseBackupPayload,
  GameScore,
  LanguageId,
  LayoutId,
  Lesson,
  LessonProgress,
  NavSection,
  PracticeSession,
  TypingErrorRecord,
  TypingTestResult,
  UserProfile,
  UserSettings,
} from './shared/types';
import { soundEngine } from './utils/soundEngine';

const ACTIVE_USER_STORAGE_KEY = 'tmp_active_user_id';

const SHORTCUT_MAP: Record<string, NavSection> = {
  '1': 'dashboard',
  '2': 'lessons',
  '3': 'practice',
  '4': 'test',
  '5': 'games',
  '6': 'keyboard',
  '7': 'guide3d',
  '8': 'progress',
  '9': 'certificates',
};

export default function App() {
  const [section, setSection] = useState<NavSection>('dashboard');
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [activeUserId, setActiveUserId] = useState<string>('');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [tests, setTests] = useState<TypingTestResult[]>([]);
  const [gameScores, setGameScores] = useState<GameScore[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [typingErrors, setTypingErrors] = useState<TypingErrorRecord[]>([]);

  const loadUserWorkspace = useCallback(async (userId: string) => {
    const [uSettings, uSummary, uProg, uSessions, uTests, uGames, uAch, uCerts, uErrs] =
      await Promise.all([
        storageBridge.getUserSettings(userId),
        storageBridge.getDashboardSummary(userId),
        storageBridge.listLessonProgress(userId),
        storageBridge.listPracticeSessions(userId),
        storageBridge.listTypingTests(userId),
        storageBridge.listGameScores(userId),
        storageBridge.listAchievements(userId),
        storageBridge.listCertificates(userId),
        storageBridge.listTypingErrors(userId),
      ]);

    setSettings(uSettings);
    setSummary(uSummary);
    setLessonProgress(uProg);
    setSessions(uSessions);
    setTests(uTests);
    setGameScores(uGames);
    setAchievements(uAch);
    setCertificates(uCerts);
    setTypingErrors(uErrs);
  }, []);

  const refreshAll = useCallback(
    async (preferredUserId?: string) => {
      const allUsers = await storageBridge.listUsers();
      setUsers(allUsers);
      const savedId =
        preferredUserId || window.localStorage.getItem(ACTIVE_USER_STORAGE_KEY) || '';
      const chosen = allUsers.find((u) => u.id === savedId) ?? allUsers[0];
      if (!chosen) throw new Error('No local user profile found in SQLite database.');
      setActiveUserId(chosen.id);
      window.localStorage.setItem(ACTIVE_USER_STORAGE_KEY, chosen.id);
      await loadUserWorkspace(chosen.id);
    },
    [loadUserWorkspace]
  );

  useEffect(() => {
    (async () => {
      try {
        await refreshAll();
      } catch (err) {
        setInitError(
          err instanceof Error ? err.message : 'Failed to initialize offline SQLite storage.'
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshAll]);

  // Apply light/dark theme class on <html> and sound setting
  useEffect(() => {
    if (!settings) return;
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings]);

  // Global keyboard shortcuts (Alt+1..9) + tactile UI button click sounds
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && SHORTCUT_MAP[e.key]) {
        e.preventDefault();
        soundEngine.playUiClick();
        setSection(SHORTCUT_MAP[e.key]);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('button, [role="button"], select, a') as HTMLElement | null;
      if (!interactive) return;
      if (interactive.dataset.noUiSound === 'true') return;
      if ((interactive as HTMLButtonElement).disabled) return;
      soundEngine.playUiClick();
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, []);

  const activeUser = users.find((u) => u.id === activeUserId) ?? users[0];

  const handleUpdateUser = async (patch: Partial<UserProfile>) => {
    if (!activeUser) return;
    const updated = await storageBridge.updateUser(activeUser.id, patch);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  const handleChangeLanguage = async (langId: LanguageId) => {
    await handleUpdateUser({
      preferredLanguage: langId,
      preferredLayout: LANGUAGES[langId].defaultLayoutId,
    });
  };

  const handleChangeLayout = async (layoutId: LayoutId) => {
    await handleUpdateUser({ preferredLayout: layoutId });
  };

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    if (!activeUser) return;
    const updated = await storageBridge.updateUserSettings(activeUser.id, patch);
    setSettings(updated);
  };

  const handleSaveLessonAttempt = async (lesson: Lesson, metrics: TypingCompleteMetrics) => {
    if (!activeUser) return;
    await storageBridge.saveLessonAttempt({
      userId: activeUser.id,
      lessonId: lesson.id,
      languageId: lesson.languageId,
      layoutId: lesson.layoutId ?? activeUser.preferredLayout,
      wpm: metrics.netWpm,
      accuracy: metrics.accuracy,
      durationSec: metrics.durationSec,
      wordsTyped: metrics.wordsTyped,
      completed: true,
      errors: metrics.errors,
    });
    await loadUserWorkspace(activeUser.id);
  };

  const handleRecordPractice = async (metrics: TypingCompleteMetrics) => {
    if (!activeUser) return;
    await storageBridge.recordPracticeSession({
      userId: activeUser.id,
      languageId: activeUser.preferredLanguage,
      layoutId: activeUser.preferredLayout,
      sessionType: 'practice',
      durationSec: metrics.durationSec,
      wordsTyped: metrics.wordsTyped,
      wpm: metrics.netWpm,
      accuracy: metrics.accuracy,
    });
    await loadUserWorkspace(activeUser.id);
  };

  const handleSaveTest = async (
    result: Omit<TypingTestResult, 'id' | 'createdAt'>
  ): Promise<TypingTestResult> => {
    const saved = await storageBridge.saveTypingTest(result);
    if (activeUser) await loadUserWorkspace(activeUser.id);
    return saved;
  };

  const handleSaveGameScore = async (
    score: Omit<GameScore, 'id' | 'createdAt'>
  ): Promise<GameScore> => {
    const saved = await storageBridge.saveGameScore(score);
    if (activeUser) await loadUserWorkspace(activeUser.id);
    return saved;
  };

  const handleSaveCustomMappings = async (next: CustomLayoutOverrides) => {
    await handleUpdateSettings({ customLayoutMappings: next });
  };

  const handleIssueCertificate = async (input: {
    userId: string;
    studentName: string;
    languageId: LanguageId;
    courseLevel: UserProfile['currentLevel'];
    wpm: number;
    accuracy: number;
  }): Promise<Certificate> => {
    const cert = await storageBridge.issueCertificate(input);
    await loadUserWorkspace(input.userId);
    return cert;
  };

  const handleSelectUser = async (userId: string) => {
    setActiveUserId(userId);
    window.localStorage.setItem(ACTIVE_USER_STORAGE_KEY, userId);
    await loadUserWorkspace(userId);
  };

  const handleCreateUser = async (input: {
    username: string;
    avatarColor: string;
    preferredLanguage: LanguageId;
    preferredLayout: LayoutId;
  }) => {
    const created = await storageBridge.createUser(input);
    await refreshAll(created.id);
  };

  const handleDeleteUser = async (userId: string) => {
    await storageBridge.deleteUser(userId);
    await refreshAll();
  };

  const handleRestoreBackup = async (payload: DatabaseBackupPayload) => {
    await storageBridge.restoreBackup(payload);
    await refreshAll();
  };

  const handleResetProgress = async () => {
    if (!activeUser) return;
    await storageBridge.resetUserProgress(activeUser.id);
    await loadUserWorkspace(activeUser.id);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
        <div className="text-center space-y-2">
          <div className="text-lg font-semibold">Typing Master Pro</div>
          <div className="text-sm text-slate-500">Opening offline SQLite database...</div>
        </div>
      </div>
    );
  }

  if (initError || !activeUser || !settings || !summary) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h1 className="text-lg font-semibold text-rose-700 dark:text-rose-400">
            Database Initialization Error
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {initError ?? 'Unable to load local profile state.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      activeSection={section}
      onNavigate={setSection}
      activeUser={activeUser}
      theme={settings.theme}
      soundEnabled={settings.soundEnabled}
      onToggleTheme={() => {
        const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
        soundEngine.playToggle(nextTheme === 'dark');
        void handleUpdateSettings({ theme: nextTheme });
      }}
      onToggleSound={() => {
        const nextSound = !settings.soundEnabled;
        soundEngine.setEnabled(nextSound);
        if (nextSound) soundEngine.playToggle(true);
        void handleUpdateSettings({ soundEnabled: nextSound });
      }}
      onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
      onChangeLayout={(layout) => void handleChangeLayout(layout)}
    >
      {section === 'dashboard' ? (
        <DashboardPage user={activeUser} summary={summary} onNavigate={setSection} />
      ) : null}

      {section === 'lessons' ? (
        <LessonsPage
          user={activeUser}
          settings={settings}
          lessonProgress={lessonProgress}
          onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
          onChangeLayout={(layout) => void handleChangeLayout(layout)}
          onSaveAttempt={handleSaveLessonAttempt}
        />
      ) : null}

      {section === 'practice' ? (
        <PracticePage
          user={activeUser}
          settings={settings}
          typingErrors={typingErrors}
          onRecordSession={handleRecordPractice}
          onSaveCustomMappings={handleSaveCustomMappings}
        />
      ) : null}

      {section === 'test' ? (
        <TypingTestPage
          user={activeUser}
          settings={settings}
          recentTests={tests}
          onSaveTest={handleSaveTest}
        />
      ) : null}

      {section === 'games' ? (
        <GamesPage
          user={activeUser}
          settings={settings}
          gameScores={gameScores}
          onSaveGameScore={handleSaveGameScore}
        />
      ) : null}

      {section === 'keyboard' ? (
        <VirtualKeyboardPage
          user={activeUser}
          settings={settings}
          onChangeLayout={(layout) => void handleChangeLayout(layout)}
        />
      ) : null}

      {section === 'guide3d' ? (
        <FingerGuide3DPage settings={settings} layoutId={activeUser.preferredLayout} />
      ) : null}

      {section === 'progress' ? (
        <ProgressPage
          user={activeUser}
          sessions={sessions}
          tests={tests}
          lessonProgress={lessonProgress}
          gameScores={gameScores}
          achievements={achievements}
          typingErrors={typingErrors}
        />
      ) : null}

      {section === 'certificates' ? (
        <CertificatesPage
          user={activeUser}
          summary={summary}
          certificates={certificates}
          onIssueCertificate={handleIssueCertificate}
        />
      ) : null}

      {section === 'profiles' ? (
        <ProfilesPage
          users={users}
          activeUserId={activeUser.id}
          onSelectUser={(id) => void handleSelectUser(id)}
          onCreateUser={handleCreateUser}
          onDeleteUser={handleDeleteUser}
        />
      ) : null}

      {section === 'settings' ? (
        <SettingsPage
          user={activeUser}
          settings={settings}
          onUpdateUser={handleUpdateUser}
          onUpdateSettings={handleUpdateSettings}
          onExportBackup={() => storageBridge.exportBackup()}
          onRestoreBackup={handleRestoreBackup}
          onResetProgress={handleResetProgress}
        />
      ) : null}

      {section === 'about' ? <AboutPage /> : null}
    </AppShell>
  );
}
