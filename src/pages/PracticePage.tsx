import React, { useMemo, useState } from 'react';
import { TypingCompleteMetrics, TypingWorkspace } from '../components/TypingWorkspace';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { getEffectiveLayoutMap } from '../keyboard-layouts/layouts';
import { ALL_PHYSICAL_KEYS } from '../keyboard-layouts/physicalKeys';
import { GAME_SENTENCES, GAME_WORD_BANKS } from '../lesson-engine/gameContent';
import {
  CustomLayoutOverrides,
  TypingErrorRecord,
  UserProfile,
  UserSettings,
} from '../shared/types';

interface PracticePageProps {
  user: UserProfile;
  settings: UserSettings;
  typingErrors: TypingErrorRecord[];
  onRecordSession: (metrics: TypingCompleteMetrics) => Promise<void>;
  onSaveCustomMappings: (next: CustomLayoutOverrides) => Promise<void>;
}

export const PracticePage: React.FC<PracticePageProps> = ({
  user,
  settings,
  typingErrors,
  onRecordSession,
  onSaveCustomMappings,
}) => {
  const [mode, setMode] = useState<'guided' | 'custom' | 'difficult' | 'keymap'>('guided');
  const [customText, setCustomText] = useState(
    'Type your own paragraph, vocabulary list, or code snippet here to practice completely offline.'
  );
  const [activePromptSeed, setActivePromptSeed] = useState(0);

  const difficultKeysTarget = useMemo(() => {
    const langErrors = typingErrors.filter((e) => e.languageId === user.preferredLanguage);
    if (langErrors.length === 0) {
      return GAME_WORD_BANKS[user.preferredLanguage][settings.practiceDifficulty].join(' ');
    }
    const chars = langErrors.slice(0, 8).map((e) => e.expectedChar);
    return Array.from({ length: 24 }, (_, idx) => chars[idx % chars.length]).join(' ');
  }, [typingErrors, user.preferredLanguage, settings.practiceDifficulty]);

  const guidedTarget = useMemo(() => {
    const sentences = GAME_SENTENCES[user.preferredLanguage];
    return sentences[activePromptSeed % sentences.length];
  }, [user.preferredLanguage, activePromptSeed]);

  const targetText =
    mode === 'custom'
      ? customText.trim() || 'Enter practice text above.'
      : mode === 'difficult'
      ? difficultKeysTarget
      : guidedTarget;

  const effectiveMap = useMemo(
    () => getEffectiveLayoutMap(user.preferredLayout, settings.customLayoutMappings),
    [user.preferredLayout, settings.customLayoutMappings]
  );

  const editableKeys = useMemo(
    () => ALL_PHYSICAL_KEYS.filter((k) => !k.isModifier && k.code !== 'Space'),
    []
  );

  const handleKeyOverrideChange = (
    code: string,
    field: 'normal' | 'shift',
    value: string
  ) => {
    const existingForLayout = settings.customLayoutMappings?.[user.preferredLayout] ?? {};
    const nextOverrides: CustomLayoutOverrides = {
      ...(settings.customLayoutMappings ?? {}),
      [user.preferredLayout]: {
        ...existingForLayout,
        [code]: {
          ...existingForLayout[code],
          [field]: value,
        },
      },
    };
    void onSaveCustomMappings(nextOverrides);
  };

  const handleResetMappings = () => {
    const nextOverrides: CustomLayoutOverrides = {
      ...(settings.customLayoutMappings ?? {}),
    };
    delete nextOverrides[user.preferredLayout];
    void onSaveCustomMappings(nextOverrides);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {(
            [
              ['guided', 'Free Practice'],
              ['difficult', 'Weak Keys Drill'],
              ['custom', 'Custom Passage'],
              ['keymap', 'Layout Customizer'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'guided' ? (
          <button
            type="button"
            onClick={() => setActivePromptSeed((s) => s + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Next Passage
          </button>
        ) : null}
      </div>

      {mode === 'custom' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <label
            htmlFor="custom-practice-passage"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
          >
            Custom Practice Text ({LANGUAGES[user.preferredLanguage].name})
          </label>
          <textarea
            id="custom-practice-passage"
            rows={2}
            dir={LANGUAGES[user.preferredLanguage].direction}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 ${LANGUAGES[user.preferredLanguage].fontClass}`}
          />
        </div>
      ) : null}

      {mode === 'keymap' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Custom Key Mapping Editor ({user.preferredLayout})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Customize normal and Shift key outputs for fixed layouts (including Bangla Bijoy-style, Arabic 101, and Urdu).
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetMappings}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Reset Layout to Default
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
            {editableKeys.map((k) => {
              const m = effectiveMap[k.code] ?? { normal: k.qwertyLabel, shift: k.shiftLabel ?? '' };
              return (
                <div
                  key={k.code}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5 space-y-1.5"
                >
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {k.qwertyLabel.toUpperCase()} ({k.code})
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      aria-label={`${k.code} normal key`}
                      value={m.normal}
                      onChange={(e) => handleKeyOverrideChange(k.code, 'normal', e.target.value)}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-center text-sm"
                    />
                    <input
                      aria-label={`${k.code} shift key`}
                      value={m.shift}
                      onChange={(e) => handleKeyOverrideChange(k.code, 'shift', e.target.value)}
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-center text-sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <TypingWorkspace
          title={
            mode === 'difficult'
              ? 'Weak Keys Targeted Drill'
              : mode === 'custom'
              ? 'Custom Text Practice'
              : 'Free Practice Session'
          }
          subtitle="Type freely at your own pace. Your speed and accuracy are logged to your local profile."
          targetText={targetText}
          languageId={user.preferredLanguage}
          layoutId={user.preferredLayout}
          fontSizePx={settings.fontSizePx}
          theme={settings.theme}
          animationsEnabled={settings.animationsEnabled}
          show3DHandsDefault={settings.show3DHandsInLessons}
          customOverrides={settings.customLayoutMappings}
          hasNextLesson={mode === 'guided'}
          onNextLesson={() => setActivePromptSeed((s) => s + 1)}
          onComplete={(metrics) => {
            void onRecordSession(metrics);
          }}
        />
      )}
    </div>
  );
};
