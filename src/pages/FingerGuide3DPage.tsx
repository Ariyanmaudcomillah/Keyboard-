import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { Hand3DScene } from '../animations/Hand3DScene';
import { KEY_BY_CODE } from '../keyboard-layouts/physicalKeys';
import { FingerId, UserSettings } from '../shared/types';

interface FingerGuide3DPageProps {
  settings: UserSettings;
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

export const FingerGuide3DPage: React.FC<FingerGuide3DPageProps> = ({ settings }) => {
  const [selectedCode, setSelectedCode] = useState<string>('KeyF');
  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [shiftReq, setShiftReq] = useState(false);
  const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<string>(
    'Active: Articulated Sculpted 3D Human Hands'
  );

  const spec = KEY_BY_CODE[selectedCode];
  const activeFinger: FingerId | null = spec?.finger ?? null;

  const triggerKeyStrike = (code: string) => {
    setSelectedCode(code);
    setPressedCode(code);
    window.setTimeout(() => setPressedCode(null), 260);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (KEY_BY_CODE[e.code]) {
        if (e.code === 'Space') e.preventDefault();
        setShiftReq(e.shiftKey);
        triggerKeyStrike(e.code);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
    const url = URL.createObjectURL(file);
    setCustomGlbUrl(url);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Interactive 3D Articulated Hand &amp; Finger Guide
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {modelStatus} · Click any key below or press a physical key to preview joint reach and keystroke depression.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShiftReq((s) => !s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              shiftReq
                ? 'bg-amber-600 text-white border-amber-700'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {shiftReq ? 'Shift Pose: ON' : 'Shift Pose: OFF'}
          </button>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Load Local GLB Model
            <input
              type="file"
              accept=".glb,.gltf"
              onChange={handleGlbUpload}
              className="hidden"
            />
          </label>

          {customGlbUrl ? (
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(customGlbUrl);
                setCustomGlbUrl(null);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Restore Built-in Hands
            </button>
          ) : null}
        </div>
      </div>

      <Hand3DScene
        targetKeyCode={selectedCode}
        targetFinger={activeFinger}
        pressedKeyCode={pressedCode}
        shiftRequired={shiftReq}
        animationsEnabled={settings.animationsEnabled}
        theme={settings.theme}
        externalGlbUrl={customGlbUrl}
        onModelStatusChange={setModelStatus}
      />

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Test Keystroke Reach &amp; Finger Return Animation
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_KEYS.map((code) => {
            const k = KEY_BY_CODE[code];
            const active = selectedCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => triggerKeyStrike(code)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium cursor-pointer transition-colors ${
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
