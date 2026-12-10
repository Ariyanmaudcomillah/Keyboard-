import React, { useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { getLayoutsForLanguage, LANGUAGES } from '../keyboard-layouts/languages';
import {
  DatabaseBackupPayload,
  DifficultyLevel,
  LanguageId,
  LayoutId,
  UserProfile,
  UserSettings,
} from '../shared/types';
import { triggerFileDownload } from '../utils/exportUtils';

interface SettingsPageProps {
  user: UserProfile;
  settings: UserSettings;
  onUpdateUser: (patch: Partial<UserProfile>) => Promise<void>;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onExportBackup: () => Promise<DatabaseBackupPayload>;
  onRestoreBackup: (payload: DatabaseBackupPayload) => Promise<void>;
  onResetProgress: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  settings,
  onUpdateUser,
  onUpdateSettings,
  onExportBackup,
  onRestoreBackup,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const availableLayouts = getLayoutsForLanguage(user.preferredLanguage);

  const handleExport = async () => {
    try {
      const payload = await onExportBackup();
      triggerFileDownload(
        JSON.stringify(payload, null, 2),
        `typing-master-pro-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      setFeedback({ type: 'ok', text: 'Local database backup exported successfully.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Backup export failed.',
      });
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DatabaseBackupPayload;
      await onRestoreBackup(parsed);
      setFeedback({ type: 'ok', text: 'Backup restored into local SQLite database.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Invalid backup file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Appearance & Typing Preferences */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Preferences &amp; Language Settings
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-theme"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Interface Theme
            </label>
            <select
              id="settings-theme"
              value={settings.theme}
              onChange={(e) =>
                void onUpdateSettings({ theme: e.target.value as 'light' | 'dark' })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-lang"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Active Language
            </label>
            <select
              id="settings-lang"
              value={user.preferredLanguage}
              onChange={(e) => {
                const lang = e.target.value as LanguageId;
                void onUpdateUser({
                  preferredLanguage: lang,
                  preferredLayout: LANGUAGES[lang].defaultLayoutId,
                });
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              {Object.values(LANGUAGES).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-layout"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Active Keyboard Layout
            </label>
            <select
              id="settings-layout"
              value={user.preferredLayout}
              onChange={(e) =>
                void onUpdateUser({ preferredLayout: e.target.value as LayoutId })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              {availableLayouts.map((ly) => (
                <option key={ly.id} value={ly.id}>
                  {ly.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-difficulty"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Practice &amp; Game Difficulty
            </label>
            <select
              id="settings-difficulty"
              value={settings.practiceDifficulty}
              onChange={(e) =>
                void onUpdateSettings({
                  practiceDifficulty: e.target.value as DifficultyLevel,
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm capitalize"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-fontsize"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Typing Passage Font Size: {settings.fontSizePx}px
            </label>
            <input
              id="settings-fontsize"
              type="range"
              min={16}
              max={34}
              value={settings.fontSizePx}
              onChange={(e) =>
                void onUpdateSettings({ fontSizePx: Number(e.target.value) })
              }
              className="w-full accent-sky-600"
            />
          </div>

          <div>
            <label
              htmlFor="settings-test-duration"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Default Speed Test Duration
            </label>
            <select
              id="settings-test-duration"
              value={settings.defaultTestDurationSec}
              onChange={(e) =>
                void onUpdateSettings({
                  defaultTestDurationSec: Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value={60}>1 minute</option>
              <option value={120}>2 minutes</option>
              <option value={180}>3 minutes</option>
              <option value={300}>5 minutes</option>
              <option value={600}>10 minutes</option>
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Mechanical Keystroke Sound Effects
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => void onUpdateSettings({ soundEnabled: e.target.checked })}
              className="w-4 h-4 accent-sky-600"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Smooth Hand &amp; Interface Animations
            </span>
            <input
              type="checkbox"
              checked={settings.animationsEnabled}
              onChange={(e) =>
                void onUpdateSettings({ animationsEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-sky-600"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Show Animated Hands on Keyboard During Lessons
            </span>
            <input
              type="checkbox"
              checked={settings.show3DHandsInLessons}
              onChange={(e) =>
                void onUpdateSettings({ show3DHandsInLessons: e.target.checked })
              }
              className="w-4 h-4 accent-sky-600"
            />
          </label>
        </div>
      </div>

      {/* Database Backup, Restore & Reset */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Local Database Backup &amp; Reset
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All profiles, progress, tests, games, and certificates are stored permanently on your local device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Database Backup
          </button>

          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restore Backup File
            <input
              type="file"
              accept=".json"
              onChange={(e) => void handleRestoreFile(e)}
              className="hidden"
            />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Current User Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onResetProgress();
                  setConfirmReset(false);
                  setFeedback({
                    type: 'ok',
                    text: `Cleared learning history for ${user.username}.`,
                  });
                }}
                className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
