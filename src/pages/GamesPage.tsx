import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { processPhysicalKeyInput } from '../keyboard-layouts/inputMethod';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { GAME_SENTENCES, GAME_WORD_BANKS } from '../lesson-engine/gameContent';
import {
  DifficultyLevel,
  GameId,
  GameScore,
  UserProfile,
  UserSettings,
} from '../shared/types';
import { soundEngine } from '../utils/soundEngine';

interface GamesPageProps {
  user: UserProfile;
  settings: UserSettings;
  gameScores: GameScore[];
  onSaveGameScore: (
    score: Omit<GameScore, 'id' | 'createdAt'>
  ) => Promise<GameScore>;
}

const GAME_CATALOG: Array<{ id: GameId; title: string; desc: string; durationSec: number }> = [
  {
    id: 'word-challenge',
    title: 'Word Challenge',
    desc: 'Type target words accurately to build consecutive combo multipliers.',
    durationSec: 45,
  },
  {
    id: 'falling-words',
    title: 'Falling Words',
    desc: 'Clear falling words before they reach the bottom deck (3 lives).',
    durationSec: 60,
  },
  {
    id: 'speed-challenge',
    title: 'Speed Challenge',
    desc: 'Race against a 40-second clock for maximum words per minute.',
    durationSec: 40,
  },
  {
    id: 'accuracy-challenge',
    title: 'Accuracy Challenge',
    desc: 'High-precision mode where wrong submissions cost a life.',
    durationSec: 50,
  },
  {
    id: 'sentence-challenge',
    title: 'Sentence Challenge',
    desc: 'Complete full sentences accurately under time pressure.',
    durationSec: 60,
  },
  {
    id: 'timed-challenge',
    title: 'Timed Typing Challenge',
    desc: 'Classic 60-second arcade typing sprint with live WPM scoring.',
    durationSec: 60,
  },
];

interface FallingItem {
  id: number;
  word: string;
  xPct: number;
  yPct: number;
  speed: number;
}

export const GamesPage: React.FC<GamesPageProps> = ({
  user,
  settings,
  gameScores,
  onSaveGameScore,
}) => {
  const langMeta = LANGUAGES[user.preferredLanguage];
  const [selectedGame, setSelectedGame] = useState<GameId>('word-challenge');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(settings.practiceDifficulty);
  const [status, setStatus] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(45);
  const [attempts, setAttempts] = useState(0);
  const [hits, setHits] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [phoneticBuffer, setPhoneticBuffer] = useState('');
  const [targetWord, setTargetWord] = useState('');
  const [fallingItems, setFallingItems] = useState<FallingItem[]>([]);
  const nextFallId = useRef(1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const gameOverSavedRef = useRef(false);

  const wordBank = useMemo(() => {
    if (selectedGame === 'sentence-challenge') {
      return GAME_SENTENCES[user.preferredLanguage];
    }
    return GAME_WORD_BANKS[user.preferredLanguage][difficulty];
  }, [selectedGame, user.preferredLanguage, difficulty]);

  const bestScoreForGame = useMemo(() => {
    const matches = gameScores.filter(
      (g) => g.gameId === selectedGame && g.languageId === user.preferredLanguage
    );
    return matches.length > 0 ? Math.max(...matches.map((m) => m.score)) : 0;
  }, [gameScores, selectedGame, user.preferredLanguage]);

  const pickRandomWord = () => wordBank[Math.floor(Math.random() * wordBank.length)];

  const startGame = () => {
    const meta = GAME_CATALOG.find((g) => g.id === selectedGame)!;
    setScore(0);
    setCombo(0);
    setLives(3);
    setAttempts(0);
    setHits(0);
    setCurrentInput('');
    setPhoneticBuffer('');
    setTimeLeft(meta.durationSec);
    setTargetWord(pickRandomWord());
    setFallingItems([
      { id: nextFallId.current++, word: pickRandomWord(), xPct: 20, yPct: 8, speed: 6 },
      { id: nextFallId.current++, word: pickRandomWord(), xPct: 62, yPct: 0, speed: 5.5 },
    ]);
    gameOverSavedRef.current = false;
    soundEngine.playLessonStart();
    setStatus('playing');
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  // End game & save score to SQLite
  const finishGame = (finalScore: number, totalHits: number, totalAttempts: number) => {
    if (gameOverSavedRef.current) return;
    gameOverSavedRef.current = true;
    setStatus('gameover');
    const meta = GAME_CATALOG.find((g) => g.id === selectedGame)!;
    const elapsedSec = Math.max(5, meta.durationSec - timeLeft);
    const estWpm = Math.round((totalHits * 5) / (elapsedSec / 60) / 5 * 5);
    const accuracy =
      totalAttempts > 0 ? Math.round((totalHits / totalAttempts) * 1000) / 10 : 100;
    soundEngine.playSuccessChime();
    void onSaveGameScore({
      userId: user.id,
      gameId: selectedGame,
      languageId: user.preferredLanguage,
      difficulty,
      score: finalScore,
      wpm: estWpm,
      accuracy,
    });
  };

  // Game countdown timer
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === 'playing' && timeLeft === 0) {
      finishGame(score, hits, attempts);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, status]);

  // Falling Words tick loop
  useEffect(() => {
    if (status !== 'playing' || selectedGame !== 'falling-words') return;
    const speedFactor = difficulty === 'advanced' ? 1.5 : difficulty === 'intermediate' ? 1.2 : 0.9;
    const id = window.setInterval(() => {
      setFallingItems((prev) => {
        let lostLife = false;
        const moved = prev
          .map((item) => ({ ...item, yPct: item.yPct + item.speed * 0.25 * speedFactor }))
          .filter((item) => {
            if (item.yPct >= 88) {
              lostLife = true;
              return false;
            }
            return true;
          });

        if (lostLife) {
          soundEngine.playKeystroke(false);
          setLives((l) => {
            const nextL = l - 1;
            if (nextL <= 0) {
              finishGame(score, hits, attempts);
            }
            return Math.max(0, nextL);
          });
        }

        if (moved.length < 3 && Math.random() < 0.18) {
          moved.push({
            id: nextFallId.current++,
            word: pickRandomWord(),
            xPct: 10 + Math.floor(Math.random() * 68),
            yPct: 4,
            speed: 4.5 + Math.random() * 3,
          });
        }
        return moved;
      });
    }, 150);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, selectedGame, difficulty, score, hits, attempts]);

  const handleSubmitWord = (submittedText: string) => {
    const clean = submittedText.trim().normalize('NFC');
    if (!clean) return;

    setAttempts((a) => a + 1);

    if (selectedGame === 'falling-words') {
      const matchIdx = fallingItems.findIndex((i) => i.word.normalize('NFC') === clean);
      if (matchIdx >= 0) {
        soundEngine.playKeystroke(true);
        const pts = (10 + combo * 2) * (difficulty === 'advanced' ? 2 : 1);
        setScore((s) => s + pts);
        setCombo((c) => c + 1);
        setHits((h) => h + 1);
        setFallingItems((prev) => prev.filter((_, idx) => idx !== matchIdx));
        setCurrentInput('');
        setPhoneticBuffer('');
      } else {
        soundEngine.playKeystroke(false);
        setCombo(0);
      }
      return;
    }

    if (clean === targetWord.normalize('NFC')) {
      soundEngine.playKeystroke(true);
      const nextCombo = combo + 1;
      const mult = difficulty === 'advanced' ? 2 : difficulty === 'intermediate' ? 1.5 : 1;
      const pts = Math.round((15 + nextCombo * 3) * mult);
      setScore((s) => s + pts);
      setCombo(nextCombo);
      setHits((h) => h + 1);
      setTargetWord(pickRandomWord());
      setCurrentInput('');
      setPhoneticBuffer('');
    } else {
      soundEngine.playKeystroke(false);
      setCombo(0);
      if (selectedGame === 'accuracy-challenge') {
        const nextLives = lives - 1;
        setLives(nextLives);
        if (nextLives <= 0) {
          finishGame(score, hits, attempts + 1);
        }
      }
      setCurrentInput('');
      setPhoneticBuffer('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (status !== 'playing') return;
    if (e.key === 'Enter' || (e.key === ' ' && selectedGame !== 'sentence-challenge')) {
      e.preventDefault();
      handleSubmitWord(currentInput);
      return;
    }

    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.nativeEvent.isComposing || e.key === 'Process') return;

    const res = processPhysicalKeyInput({
      layoutId: user.preferredLayout,
      code: e.code,
      key: e.key,
      shiftKey: e.shiftKey,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      currentText: currentInput,
      phoneticBuffer,
      customOverrides: settings.customLayoutMappings,
    });

    if (res.handled) {
      e.preventDefault();
      setCurrentInput(res.nextText);
      setPhoneticBuffer(res.nextPhoneticBuffer);
      // Instant clear in Falling Words when exact match is typed
      if (
        selectedGame === 'falling-words' &&
        fallingItems.some((item) => item.word.normalize('NFC') === res.nextText.trim().normalize('NFC'))
      ) {
        handleSubmitWord(res.nextText);
      }
    }
  };

  const gameAccuracy = attempts > 0 ? Math.round((hits / attempts) * 100) : 100;

  return (
    <div className="space-y-5">
      {/* Game Selector Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {GAME_CATALOG.map((g) => {
          const active = selectedGame === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGame(g.id);
                setStatus('idle');
              }}
              className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                active
                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="text-xs font-semibold truncate">{g.title}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {g.durationSec}s
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Game Arena */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {GAME_CATALOG.find((g) => g.id === selectedGame)?.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {GAME_CATALOG.find((g) => g.id === selectedGame)?.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Game difficulty"
              value={difficulty}
              disabled={status === 'playing'}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-medium capitalize"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span>Score: <strong className="text-sky-600 dark:text-sky-400">{score}</strong></span>
              <span>Time: <strong>{timeLeft}s</strong></span>
              <span>Best: <strong className="text-amber-600 dark:text-amber-400">{bestScoreForGame}</strong></span>
              {(selectedGame === 'falling-words' || selectedGame === 'accuracy-challenge') ? (
                <span>Lives: <strong className="text-rose-600 dark:text-rose-400">{lives}</strong></span>
              ) : null}
            </div>
          </div>
        </div>

        {status === 'idle' ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Language: <strong>{langMeta.name} ({langMeta.nativeName})</strong> · Layout:{' '}
              <strong>{user.preferredLayout}</strong>
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Start Game
            </button>
          </div>
        ) : status === 'gameover' ? (
          <div className="py-10 text-center space-y-4" data-testid="game-over-panel">
            <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Game Over — Score Saved
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 font-mono tabular-nums">
                Final Score: {score} · Accuracy: {gameAccuracy}% · Words Cleared: {hits}
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {selectedGame === 'falling-words' ? (
              <div className="relative h-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden">
                {fallingItems.map((item) => (
                  <div
                    key={item.id}
                    dir={langMeta.direction}
                    style={{ left: `${item.xPct}%`, top: `${item.yPct}%` }}
                    className={`absolute px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-sky-500/40 text-sm font-semibold text-slate-900 dark:text-slate-100 shadow-sm ${langMeta.fontClass}`}
                  >
                    {item.word}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-center">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Type target {selectedGame === 'sentence-challenge' ? 'sentence' : 'word'} &amp; press Enter or Space
                </div>
                <div
                  dir={langMeta.direction}
                  className={`text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 ${langMeta.fontClass}`}
                  data-testid="game-target-word"
                >
                  {targetWord}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                dir={langMeta.direction}
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type here..."
                aria-label="Game typing input"
                className={`flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${langMeta.fontClass}`}
              />
              <button
                type="button"
                onClick={() => handleSubmitWord(currentInput)}
                className="px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Submit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
