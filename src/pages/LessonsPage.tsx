import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { TypingCompleteMetrics, TypingWorkspace } from '../components/TypingWorkspace';
import { getLayoutsForLanguage, KEYBOARD_LAYOUTS, LANGUAGES } from '../keyboard-layouts/languages';
import { getLessonsByLanguage } from '../lesson-engine/lessons';
import {
  DifficultyLevel,
  LanguageId,
  LayoutId,
  Lesson,
  LessonProgress,
  UserProfile,
  UserSettings,
} from '../shared/types';

interface LessonsPageProps {
  user: UserProfile;
  settings: UserSettings;
  lessonProgress: LessonProgress[];
  onChangeLanguage: (langId: LanguageId) => void;
  onChangeLayout: (layoutId: LayoutId) => void;
  onSaveAttempt: (lesson: Lesson, metrics: TypingCompleteMetrics) => Promise<void>;
}

export const LessonsPage: React.FC<LessonsPageProps> = ({
  user,
  settings,
  lessonProgress,
  onChangeLanguage,
  onChangeLayout,
  onSaveAttempt,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | DifficultyLevel>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const lessons = useMemo(
    () => getLessonsByLanguage(user.preferredLanguage),
    [user.preferredLanguage]
  );

  const filteredLessons = useMemo(
    () =>
      levelFilter === 'all'
        ? lessons
        : lessons.filter((l) => l.level === levelFilter),
    [lessons, levelFilter]
  );

  const progressMap = useMemo(
    () => new Map(lessonProgress.map((p) => [p.lessonId, p])),
    [lessonProgress]
  );

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) ?? null,
    [lessons, selectedLessonId]
  );

  const activeIndex = activeLesson
    ? lessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const nextLesson =
    activeIndex >= 0 && activeIndex + 1 < lessons.length
      ? lessons[activeIndex + 1]
      : null;

  const availableLayouts = getLayoutsForLanguage(user.preferredLanguage);

  if (activeLesson) {
    const effectiveLayout = activeLesson.layoutId ?? user.preferredLayout;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedLessonId(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            All {LANGUAGES[user.preferredLanguage].name} Lessons
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="capitalize">{activeLesson.level}</span>
            <span aria-hidden="true">·</span>
            <span>{activeLesson.category}</span>
            <span aria-hidden="true">·</span>
            <span>Target {activeLesson.targetWpm} WPM</span>
          </div>
        </div>

        <TypingWorkspace
          title={activeLesson.title}
          instructions={activeLesson.instructions}
          targetText={activeLesson.targetText}
          languageId={activeLesson.languageId}
          layoutId={effectiveLayout}
          fontSizePx={settings.fontSizePx}
          theme={settings.theme}
          animationsEnabled={settings.animationsEnabled}
          show3DHandsDefault={settings.show3DHandsInLessons}
          customOverrides={settings.customLayoutMappings}
          hasNextLesson={Boolean(nextLesson)}
          onComplete={(metrics) => {
            void onSaveAttempt(activeLesson, metrics);
          }}
          onNextLesson={() => {
            if (nextLesson) {
              setSelectedLessonId(nextLesson.id);
              if (nextLesson.layoutId) {
                onChangeLayout(nextLesson.layoutId);
              }
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Language + Level Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {Object.values(LANGUAGES).map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => {
                onChangeLanguage(lang.id);
                setSelectedLessonId(null);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                user.preferredLanguage === lang.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lang.name} ({lang.nativeName})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {availableLayouts.length > 1 ? (
            <select
              aria-label="Choose keyboard engine"
              value={user.preferredLayout}
              onChange={(e) => onChangeLayout(e.target.value as LayoutId)}
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              {availableLayouts.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      {KEYBOARD_LAYOUTS[user.preferredLayout]?.isOfficialDisclaimer ? (
        <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          {KEYBOARD_LAYOUTS[user.preferredLayout].isOfficialDisclaimer}
        </div>
      ) : null}

      {/* Lessons List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredLessons.map((lesson) => {
          const prog = progressMap.get(lesson.id);
          return (
            <div
              key={lesson.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span className="capitalize">
                    Lesson {lesson.orderIndex} · {lesson.level} · {lesson.category}
                  </span>
                  {prog?.completed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </span>
                  ) : null}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {lesson.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {lesson.instructions}
                </p>
                <div
                  dir={LANGUAGES[lesson.languageId].direction}
                  className={`mt-3 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 rounded-lg px-3 py-2 border border-slate-100 dark:border-slate-800 truncate ${LANGUAGES[lesson.languageId].fontClass}`}
                >
                  {lesson.targetText}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {prog
                    ? `Best: ${prog.bestWpm} WPM · ${prog.bestAccuracy}%`
                    : `Goal: ${lesson.targetWpm} WPM · ${lesson.targetAccuracy}%`}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (lesson.layoutId) onChangeLayout(lesson.layoutId);
                    setSelectedLessonId(lesson.id);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {prog?.completed ? 'Review Lesson' : 'Start Lesson'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
