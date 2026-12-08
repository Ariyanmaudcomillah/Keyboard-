import React, { useState } from 'react';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import { processPhysicalKeyInput } from '../keyboard-layouts/inputMethod';
import { KEYBOARD_LAYOUTS } from '../keyboard-layouts/languages';
import { FINGER_INFO, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
import { LayoutId, UserProfile, UserSettings } from '../shared/types';

interface VirtualKeyboardPageProps {
  user: UserProfile;
  settings: UserSettings;
  onChangeLayout: (layoutId: LayoutId) => void;
}

export const VirtualKeyboardPage: React.FC<VirtualKeyboardPageProps> = ({
  user,
  settings,
  onChangeLayout,
}) => {
  const [sampleText, setSampleText] = useState('');
  const [phoneticBuffer, setPhoneticBuffer] = useState('');
  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [shiftDown, setShiftDown] = useState(false);

  const layoutMeta = KEYBOARD_LAYOUTS[user.preferredLayout];

  const handleKeyClick = (spec: PhysicalKeySpec, _charOut: string, shiftUsed: boolean) => {
    if (spec.code === 'ShiftLeft' || spec.code === 'ShiftRight') {
      setShiftDown((s) => !s);
      return;
    }
    const syntheticKey =
      spec.code === 'Backspace'
        ? 'Backspace'
        : spec.code === 'Space'
        ? ' '
        : spec.code === 'Enter'
        ? 'Enter'
        : shiftUsed
        ? spec.shiftLabel ?? spec.qwertyLabel.toUpperCase()
        : spec.qwertyLabel;

    const res = processPhysicalKeyInput({
      layoutId: user.preferredLayout,
      code: spec.code,
      key: syntheticKey,
      shiftKey: shiftUsed,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      currentText: sampleText,
      phoneticBuffer,
      customOverrides: settings.customLayoutMappings,
    });

    setPressedCode(spec.code);
    window.setTimeout(() => setPressedCode(null), 150);
    setSampleText(res.nextText);
    setPhoneticBuffer(res.nextPhoneticBuffer);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {Object.values(KEYBOARD_LAYOUTS).map((ly) => (
            <button
              key={ly.id}
              type="button"
              onClick={() => {
                onChangeLayout(ly.id);
                setSampleText('');
                setPhoneticBuffer('');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                user.preferredLayout === ly.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {ly.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShiftDown((s) => !s)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 ${
            shiftDown
              ? 'bg-sky-600 text-white border-sky-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          {shiftDown ? 'Shift: ON' : 'Shift: OFF'}
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">{layoutMeta.description}</p>
          <button
            type="button"
            onClick={() => {
              setSampleText('');
              setPhoneticBuffer('');
            }}
            className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            Clear Sandbox
          </button>
        </div>

        <textarea
          rows={2}
          dir={layoutMeta.languageId === 'ar' || layoutMeta.languageId === 'ur' ? 'rtl' : 'ltr'}
          value={sampleText}
          onChange={(e) => setSampleText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Shift') {
              setShiftDown(true);
              return;
            }
            const res = processPhysicalKeyInput({
              layoutId: user.preferredLayout,
              code: e.code,
              key: e.key,
              shiftKey: e.shiftKey,
              ctrlKey: e.ctrlKey,
              altKey: e.altKey,
              metaKey: e.metaKey,
              currentText: sampleText,
              phoneticBuffer,
              customOverrides: settings.customLayoutMappings,
            });
            if (res.handled) {
              e.preventDefault();
              setPressedCode(e.code);
              window.setTimeout(() => setPressedCode(null), 150);
              setSampleText(res.nextText);
              setPhoneticBuffer(res.nextPhoneticBuffer);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === 'Shift') setShiftDown(false);
          }}
          placeholder="Click keys below or press physical keys to test this layout..."
          aria-label="Virtual keyboard sandbox input"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-base"
        />
      </div>

      <VirtualKeyboard
        layoutId={user.preferredLayout}
        customOverrides={settings.customLayoutMappings}
        pressedKeyCode={pressedCode}
        shiftActive={shiftDown}
        onVirtualKeyClick={handleKeyClick}
      />

      {/* Color-Coded Finger Zone Legend */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
          Touch-Typing Finger Zones
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          {Object.entries(FINGER_INFO).map(([id, info]) => (
            <div key={id} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: info.colorHex }}
              />
              <span>{info.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
