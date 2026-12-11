import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronLeft, Lock, Zap } from 'lucide-react';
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
import { soundEngine } from '../utils/soundEngine';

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

  const completedInLanguage = useMemo(
    () => lessons.filter((l) => progressMap.get(l.id)?.completed).length,
    [lessons, progressMap]
  );
  const coursePct = lessons.length > 0 ? Math.round((completedInLanguage / lessons.length) * 100) : 0;

  if (activeLesson) {
    const effectiveLayout = activeLesson.layoutId ?? user.preferredLayout;
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedLessonId(null)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            All {LANGUAGES[user.preferredLanguage].name} Lessons ({lessons.length})
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="capitalize">{activeLesson.level}</span>
            <span aria-hidden="true">·</span>
            <span>{activeLesson.category}</span>
            <span aria-hidden="true">·</span>
            <span>Target {activeLesson.targetWpm} WPM</span>
          </div>
        </div>

        <div className="flex items-start gap-4">
          {/* Desktop Left Lesson Progress Rail (Matches Desktop Pro Reference Layout) */}
          <aside className="hidden xl:flex flex-col gap-3 w-56 shrink-0">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-3.5 shadow-sm space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Lesson Progress</span>
              </div>

              <div className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
                {lessons.map((l) => {
                  const prog = progressMap.get(l.id);
                  const isActive = l.id === activeLesson.id;
                  const isDone = Boolean(prog?.completed);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playLessonStart();
                        if (l.layoutId) onChangeLayout(l.layoutId);
                        setSelectedLessonId(l.id);
                      }}
                      className={`w-full text-left rounded-lg px-2.5 py-2 text-xs transition-colors flex items-start gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-sky-500/15 border border-sky-500/50 text-sky-800 dark:text-sky-200'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-transparent'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        ) : isActive ? (
                          <Zap className="w-3.5 h-3.5 text-sky-400" />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium truncate">
                          {l.orderIndex}. {l.title}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {isDone
                            ? `Best ${prog?.bestWpm} WPM`
                            : isActive
                            ? 'Active'
                            : `Goal ${l.targetWpm} WPM`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Course Completion</span>
                <strong className="text-sky-600 dark:text-sky-400 font-mono">
                  {coursePct}%
                </strong>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${coursePct}%` }}
                />
              </div>
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <TypingWorkspace
              title={activeLesson.title}
              instructions={activeLesson.instructions}
              targetText={activeLesson.targetText}
              targetWpm={activeLesson.targetWpm}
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
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Language + Level Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-[#111929] p-1 rounded-lg">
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
                  ? 'bg-white dark:bg-[#1e2c44] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lang.name} ({lang.nativeName})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#111929] p-1 rounded-lg">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-white dark:bg-[#1e2c44] text-slate-900 dark:text-slate-100 shadow-sm'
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
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111929] px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100"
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLessons.map((lesson) => {
          const prog = progressMap.get(lesson.id);
          return (
            <div
              key={lesson.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#172133] p-4 flex flex-col justify-between gap-3.5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span className="capitalize">
                    Lesson {lesson.orderIndex} · {lesson.level}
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
                  className={`mt-2.5 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#111929] rounded-lg px-3 py-2 border border-slate-100 dark:border-slate-700/60 truncate ${LANGUAGES[lesson.languageId].fontClass}`}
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
                  data-no-ui-sound="true"
                  onClick={() => {
                    soundEngine.playLessonStart();
                    if (lesson.layoutId) onChangeLayout(lesson.layoutId);
                    setSelectedLessonId(lesson.id);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
