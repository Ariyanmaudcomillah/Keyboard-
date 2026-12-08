import React from 'react';
import { KEYBOARD_LAYOUTS } from '../keyboard-layouts/languages';
import { getEffectiveLayoutMap } from '../keyboard-layouts/layouts';
import { FINGER_INFO, PHYSICAL_KEYBOARD_ROWS, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
import { CustomLayoutOverrides, LayoutId } from '../shared/types';

interface VirtualKeyboardProps {
  layoutId: LayoutId;
  customOverrides?: CustomLayoutOverrides;
  nextKeyCode?: string | null;
  pressedKeyCode?: string | null;
  shiftActive?: boolean;
  shiftRequired?: boolean;
  phoneticHint?: string;
  onVirtualKeyClick?: (spec: PhysicalKeySpec, charOutput: string, shiftUsed: boolean) => void;
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  layoutId,
  customOverrides,
  nextKeyCode = null,
  pressedKeyCode = null,
  shiftActive = false,
  shiftRequired = false,
  phoneticHint,
  onVirtualKeyClick,
}) => {
  const layoutMeta = KEYBOARD_LAYOUTS[layoutId];
  const layoutMap = getEffectiveLayoutMap(layoutId, customOverrides);
  const showShifted = shiftActive || shiftRequired;

  const isTargetShift = (code: string): boolean => {
    if (!shiftRequired || !nextKeyCode) return false;
    const targetSpec = PHYSICAL_KEYBOARD_ROWS.flat().find((k) => k.code === nextKeyCode);
    if (!targetSpec) return false;
    const isLeftHandTarget = targetSpec.finger.startsWith('L_');
    return isLeftHandTarget ? code === 'ShiftRight' : code === 'ShiftLeft';
  };

  return (
    <div
      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900 p-3 select-none"
      data-testid="virtual-keyboard"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 px-1 text-xs">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
          <span>{layoutMeta.name}</span>
          {phoneticHint ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-sky-700 dark:text-sky-300">
                Phonetic input: {phoneticHint}
              </span>
            </>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
            Next Key
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
            Pressed
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 overflow-x-auto pb-1">
        {PHYSICAL_KEYBOARD_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex items-center gap-1 w-full min-w-[500px] sm:min-w-0">
            {row.map((spec) => {
              const mapping = layoutMap[spec.code];
              const primaryLabel = spec.isModifier
                ? spec.qwertyLabel
                : spec.code === 'Space'
                ? 'Space'
                : showShifted
                ? mapping?.shift ?? spec.shiftLabel ?? spec.qwertyLabel
                : mapping?.normal ?? spec.qwertyLabel;
              const secondaryLabel =
                !spec.isModifier && spec.code !== 'Space'
                  ? layoutId === 'en-qwerty'
                    ? mapping?.shift
                    : spec.qwertyLabel.toUpperCase()
                  : undefined;

              const isNext = nextKeyCode === spec.code || isTargetShift(spec.code);
              const isPressed = pressedKeyCode === spec.code;
              const fingerInfo = FINGER_INFO[spec.finger];

              let stateClasses =
                'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750';
              if (isPressed) {
                stateClasses =
                  'bg-emerald-600 text-white border-emerald-700 translate-y-[1px] shadow-inner';
              } else if (isNext) {
                stateClasses =
                  'bg-sky-600 text-white border-sky-700 ring-2 ring-sky-400/50';
              } else if (spec.isModifier) {
                stateClasses =
                  'bg-slate-200/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700';
              }

              const outputChar =
                spec.code === 'Space'
                  ? ' '
                  : spec.code === 'Enter'
                  ? '\n'
                  : spec.code === 'Backspace'
                  ? 'Backspace'
                  : showShifted
                  ? mapping?.shift ?? spec.shiftLabel ?? spec.qwertyLabel
                  : mapping?.normal ?? spec.qwertyLabel;

              return (
                <button
                  key={spec.code}
                  type="button"
                  style={{ flexGrow: spec.width, flexBasis: 0 }}
                  onClick={() => onVirtualKeyClick?.(spec, outputChar, showShifted)}
                  aria-label={`Key ${spec.qwertyLabel}${mapping ? ` (${primaryLabel})` : ''}`}
                  className={`relative min-w-0 h-11 rounded-lg border px-1 flex flex-col justify-between py-1 text-left transition-transform duration-75 cursor-pointer ${stateClasses}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[9px] opacity-65 font-mono leading-none truncate">
                      {secondaryLabel ?? ''}
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full opacity-80 shrink-0"
                      style={{ backgroundColor: fingerInfo.colorHex }}
                      title={fingerInfo.label}
                    />
                  </div>
                  <div
                    className={`w-full text-center font-medium leading-none truncate ${
                      spec.isModifier ? 'text-[10px]' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {primaryLabel}
                  </div>
                  {spec.isHomeRow ? (
                    <span className="mx-auto w-3 h-0.5 rounded-full bg-current opacity-40" />
                  ) : (
                    <span className="h-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
