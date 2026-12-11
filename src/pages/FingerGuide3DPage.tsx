import React, { useEffect, useState } from 'react';
import { Hand } from 'lucide-react';
import { InteractiveHandKeyboard } from '../animations/Hand2DFallback';
import { KEY_BY_CODE, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
import { FingerId, LayoutId, UserSettings } from '../shared/types';
import { soundEngine } from '../utils/soundEngine';

interface FingerGuide3DPageProps {
  settings: UserSettings;
  layoutId?: LayoutId;
}

const DEMO_KEYS = [
  'Digit1',
  'Digit5',
  'Digit8',
  'Backspace',
  'KeyQ',
  'KeyW',
  'KeyE',
  'KeyR',
  'KeyT',
  'KeyY',
  'KeyU',
  'KeyI',
  'KeyO',
  'KeyP',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyF',
  'KeyG',
  'KeyH',
  'KeyJ',
  'KeyK',
  'KeyL',
  'Semicolon',
  'Enter',
  'KeyZ',
  'KeyX',
  'KeyC',
  'KeyV',
  'KeyB',
  'KeyN',
  'KeyM',
  'Space',
];

export const FingerGuide3DPage: React.FC<FingerGuide3DPageProps> = ({
  settings,
  layoutId = 'en-qwerty',
}) => {
  const [selectedCode, setSelectedCode] = useState<string>('KeyJ');
  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [shiftReq, setShiftReq] = useState(false);

  const spec = KEY_BY_CODE[selectedCode];
  const activeFinger: FingerId | null = spec?.finger ?? null;

  const triggerKeyStrike = (code: string) => {
    soundEngine.playKeystroke(true);
    setSelectedCode(code);
    setPressedCode(code);
    window.setTimeout(() => setPressedCode(null), 220);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (KEY_BY_CODE[e.code]) {
        if (e.code === 'Space') e.preventDefault();
        if (e.shiftKey) setShiftReq(true);
        triggerKeyStrike(e.code);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleVirtualKey = (keySpec: PhysicalKeySpec) => {
    if (keySpec.code === 'ShiftLeft' || keySpec.code === 'ShiftRight') {
      setShiftReq((s) => !s);
      return;
    }
    triggerKeyStrike(keySpec.code);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Hand className="w-4 h-4 text-sky-600" />
            Interactive Hand &amp; Finger Position Guide
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click any key directly on the keyboard or press any physical key to see smooth finger reach and keystroke placement.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShiftReq((s) => !s)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
            shiftReq
              ? 'bg-sky-600 text-white border-sky-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          {shiftReq ? 'Shift Pose: ON' : 'Shift Pose: OFF'}
        </button>
      </div>

      <InteractiveHandKeyboard
        layoutId={layoutId}
        customOverrides={settings.customLayoutMappings}
        activeFinger={activeFinger}
        activeKeyCode={selectedCode}
        pressedKeyCode={pressedCode}
        shiftRequired={shiftReq}
        showHands
        animationsEnabled={settings.animationsEnabled}
        onVirtualKeyClick={handleVirtualKey}
      />

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Quick Key Preview Buttons
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_KEYS.map((code) => {
            const k = KEY_BY_CODE[code];
            const active = selectedCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => triggerKeyStrike(code)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-sky-600 text-white border-sky-700'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {k.qwertyLabel.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
