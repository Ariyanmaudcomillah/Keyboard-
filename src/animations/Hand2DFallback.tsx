import React from 'react';
import { FINGER_INFO } from '../keyboard-layouts/physicalKeys';
import { FingerId } from '../shared/types';

interface Hand2DFallbackProps {
  activeFinger?: FingerId | null;
  activeKeyLabel?: string;
}

const LEFT_FINGERS: Array<{ id: FingerId; x: number; y: number; h: number; label: string }> = [
  { id: 'L_PINKY', x: 32, y: 58, h: 66, label: 'Pinky' },
  { id: 'L_RING', x: 64, y: 36, h: 88, label: 'Ring' },
  { id: 'L_MIDDLE', x: 96, y: 24, h: 100, label: 'Middle' },
  { id: 'L_INDEX', x: 128, y: 38, h: 86, label: 'Index' },
  { id: 'L_THUMB', x: 162, y: 110, h: 52, label: 'Thumb' },
];

const RIGHT_FINGERS: Array<{ id: FingerId; x: number; y: number; h: number; label: string }> = [
  { id: 'R_THUMB', x: 238, y: 110, h: 52, label: 'Thumb' },
  { id: 'R_INDEX', x: 272, y: 38, h: 86, label: 'Index' },
  { id: 'R_MIDDLE', x: 304, y: 24, h: 100, label: 'Middle' },
  { id: 'R_RING', x: 336, y: 36, h: 88, label: 'Ring' },
  { id: 'R_PINKY', x: 368, y: 58, h: 66, label: 'Pinky' },
];

export const Hand2DFallback: React.FC<Hand2DFallbackProps> = ({
  activeFinger,
  activeKeyLabel,
}) => {
  const renderHand = (
    fingers: typeof LEFT_FINGERS,
    palmX: number,
    title: string
  ) => (
    <g>
      <rect
        x={palmX}
        y={118}
        width={118}
        height={86}
        rx={26}
        className="fill-amber-200/70 dark:fill-amber-900/35 stroke-slate-400/70 dark:stroke-slate-600"
        strokeWidth={2}
      />
      <text
        x={palmX + 59}
        y={168}
        textAnchor="middle"
        className="fill-slate-700 dark:fill-slate-300 text-xs font-semibold"
      >
        {title}
      </text>
      {fingers.map((f) => {
        const info = FINGER_INFO[f.id];
        const isActive = activeFinger === f.id;
        return (
          <g key={f.id}>
            <rect
              x={f.x - 12}
              y={f.y}
              width={24}
              height={f.h}
              rx={12}
              fill={isActive ? info.colorHex : undefined}
              className={
                isActive
                  ? 'stroke-white dark:stroke-slate-950'
                  : 'fill-amber-200/80 dark:fill-amber-800/40 stroke-slate-400 dark:stroke-slate-600'
              }
              strokeWidth={isActive ? 3 : 1.5}
            />
            <circle
              cx={f.x}
              cy={f.y + 12}
              r={5}
              fill={info.colorHex}
            />
            <text
              x={f.x}
              y={f.y - 6}
              textAnchor="middle"
              className="fill-slate-600 dark:fill-slate-400 text-[9px] font-medium"
            >
              {info.shortLabel}
            </text>
          </g>
        );
      })}
    </g>
  );

  return (
    <div
      className="w-full flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4"
      data-testid="hand-2d-fallback"
    >
      <svg
        viewBox="0 0 420 220"
        className="w-full max-w-[460px] h-auto"
        role="img"
        aria-label="2D anatomical finger placement guide"
      >
        {renderHand(LEFT_FINGERS, 24, 'Left Hand')}
        {renderHand(RIGHT_FINGERS, 260, 'Right Hand')}
      </svg>
      <div className="mt-2 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <span>
          Active Finger:{' '}
          <strong className="text-slate-900 dark:text-slate-100">
            {activeFinger ? FINGER_INFO[activeFinger].label : 'Home Row Resting'}
          </strong>
        </span>
        {activeKeyLabel ? (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Next Key:{' '}
              <strong className="font-mono text-sky-600 dark:text-sky-400">
                {activeKeyLabel}
              </strong>
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
};
