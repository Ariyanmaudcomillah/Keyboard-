import React, { useMemo } from 'react';
import {
  FINGER_INFO,
  HOME_ROW_CODES_BY_FINGER,
  KEY_BY_CODE,
  PHYSICAL_KEYBOARD_ROWS,
  PhysicalKeySpec,
} from '../keyboard-layouts/physicalKeys';
import { FingerId } from '../shared/types';

interface Hand2DFallbackProps {
  activeFinger?: FingerId | null;
  activeKeyCode?: string;
  activeKeyLabel?: string;
  pressedKeyCode?: string;
  shiftRequired?: boolean;
}

interface KeyBox extends PhysicalKeySpec {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

const ZONE_FILL: Record<FingerId, string> = {
  L_PINKY: '#5eb8af',
  L_RING: '#7682c8',
  L_MIDDLE: '#7bb55c',
  L_INDEX: '#d4746a',
  L_THUMB: '#9aa5b1',
  R_THUMB: '#9aa5b1',
  R_INDEX: '#c8be58',
  R_MIDDLE: '#7bb55c',
  R_RING: '#7682c8',
  R_PINKY: '#5eb8af',
};

function compute2DKeyboardBoxes(): { keys: KeyBox[]; byCode: Map<string, KeyBox> } {
  const keys: KeyBox[] = [];
  const byCode = new Map<string, KeyBox>();
  const unitW = 37.5;
  const gap = 2.6;
  const rowH = 30;
  const rowPitch = 33;
  const startY = 12;

  PHYSICAL_KEYBOARD_ROWS.forEach((row, rIdx) => {
    const totalUnits = row.reduce((s, k) => s + k.width, 0);
    const totalW = totalUnits * unitW + (row.length - 1) * gap;
    let cursorX = (640 - totalW) / 2;
    const y = startY + rIdx * rowPitch;

    row.forEach((spec) => {
      const w = spec.width * unitW;
      const box: KeyBox = {
        ...spec,
        x: cursorX,
        y,
        w,
        h: rowH,
        cx: cursorX + w / 2,
        cy: y + rowH / 2,
      };
      keys.push(box);
      byCode.set(spec.code, box);
      cursorX += w + gap;
    });
  });

  return { keys, byCode };
}

function drawTaperedFingerPath(
  baseX: number,
  baseY: number,
  tipX: number,
  tipY: number,
  baseHalfW: number,
  tipHalfW: number
): string {
  const dx = tipX - baseX;
  const dy = tipY - baseY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const p1x = baseX + nx * baseHalfW;
  const p1y = baseY + ny * baseHalfW;
  const p2x = baseX - nx * baseHalfW;
  const p2y = baseY - ny * baseHalfW;

  const midX = (baseX + tipX) * 0.5;
  const midY = (baseY + tipY) * 0.5;
  const midHalfW = (baseHalfW + tipHalfW) * 0.52;

  const m1x = midX + nx * midHalfW;
  const m1y = midY + ny * midHalfW;
  const m2x = midX - nx * midHalfW;
  const m2y = midY - ny * midHalfW;

  const t1x = tipX + nx * tipHalfW;
  const t1y = tipY + ny * tipHalfW;
  const t2x = tipX - nx * tipHalfW;
  const t2y = tipY - ny * tipHalfW;

  const capCtrlX = tipX + (dx / len) * tipHalfW * 1.35;
  const capCtrlY = tipY + (dy / len) * tipHalfW * 1.35;

  return [
    `M ${p1x.toFixed(1)} ${p1y.toFixed(1)}`,
    `Q ${m1x.toFixed(1)} ${m1y.toFixed(1)} ${t1x.toFixed(1)} ${t1y.toFixed(1)}`,
    `Q ${capCtrlX.toFixed(1)} ${capCtrlY.toFixed(1)} ${t2x.toFixed(1)} ${t2y.toFixed(1)}`,
    `Q ${m2x.toFixed(1)} ${m2y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

export const Hand2DFallback: React.FC<Hand2DFallbackProps> = ({
  activeFinger,
  activeKeyCode,
  activeKeyLabel,
  pressedKeyCode,
  shiftRequired = false,
}) => {
  const { keys, byCode } = useMemo(() => compute2DKeyboardBoxes(), []);

  const targetBox = activeKeyCode ? byCode.get(activeKeyCode) : undefined;
  const shiftCode =
    shiftRequired && activeFinger
      ? activeFinger.startsWith('L_')
        ? 'ShiftRight'
        : 'ShiftLeft'
      : undefined;

  const getKeyDisplayText = (k: KeyBox) => {
    if (k.code === 'Space') return '';
    if (k.code === 'Backspace') return '← Backspace';
    if (k.code === 'CapsLock') return 'Caps';
    if (k.code === 'ShiftLeft' || k.code === 'ShiftRight') return '⇧ Shift';
    if (k.code === 'Enter') return '↵ Enter';
    return k.qwertyLabel.toUpperCase();
  };

  const renderRealisticHand = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const palmBaseShiftX = (() => {
      if (targetBox && activeFinger?.startsWith(isLeft ? 'L_' : 'R_')) {
        const home = byCode.get(HOME_ROW_CODES_BY_FINGER[activeFinger]);
        if (home) return (targetBox.cx - home.cx) * 0.42;
      }
      if (shiftCode && ((isLeft && shiftCode === 'ShiftLeft') || (!isLeft && shiftCode === 'ShiftRight'))) {
        const shiftBox = byCode.get(shiftCode);
        const pinkyHome = byCode.get(isLeft ? 'KeyA' : 'Semicolon');
        if (shiftBox && pinkyHome) return (shiftBox.cx - pinkyHome.cx) * 0.45;
      }
      return 0;
    })();

    const palmBaseShiftY = (() => {
      if (targetBox && activeFinger?.startsWith(isLeft ? 'L_' : 'R_')) {
        const home = byCode.get(HOME_ROW_CODES_BY_FINGER[activeFinger]);
        if (home) return (targetBox.cy - home.cy) * 0.35;
      }
      return 0;
    })();

    // Anatomical knuckle anchor positions resting cleanly below Home Row
    const wristX = (isLeft ? 158 : 482) + palmBaseShiftX;
    const wristY = 278 + palmBaseShiftY * 0.4;

    const fingerSpecs: Array<{
      id: FingerId;
      knuckleX: number;
      knuckleY: number;
      baseW: number;
      tipW: number;
    }> = isLeft
      ? [
          { id: 'L_PINKY', knuckleX: 98 + palmBaseShiftX, knuckleY: 162 + palmBaseShiftY, baseW: 10.5, tipW: 8 },
          { id: 'L_RING', knuckleX: 127 + palmBaseShiftX, knuckleY: 152 + palmBaseShiftY, baseW: 11.5, tipW: 8.8 },
          { id: 'L_MIDDLE', knuckleX: 158 + palmBaseShiftX, knuckleY: 148 + palmBaseShiftY, baseW: 12, tipW: 9 },
          { id: 'L_INDEX', knuckleX: 189 + palmBaseShiftX, knuckleY: 155 + palmBaseShiftY, baseW: 11.8, tipW: 8.8 },
          { id: 'L_THUMB', knuckleX: 214 + palmBaseShiftX, knuckleY: 205 + palmBaseShiftY, baseW: 13.5, tipW: 10.5 },
        ]
      : [
          { id: 'R_THUMB', knuckleX: 406 + palmBaseShiftX, knuckleY: 205 + palmBaseShiftY, baseW: 13.5, tipW: 10.5 },
          { id: 'R_INDEX', knuckleX: 432 + palmBaseShiftX, knuckleY: 155 + palmBaseShiftY, baseW: 11.8, tipW: 8.8 },
          { id: 'R_MIDDLE', knuckleX: 463 + palmBaseShiftX, knuckleY: 148 + palmBaseShiftY, baseW: 12, tipW: 9 },
          { id: 'R_RING', knuckleX: 493 + palmBaseShiftX, knuckleY: 152 + palmBaseShiftY, baseW: 11.5, tipW: 8.8 },
          { id: 'R_PINKY', knuckleX: 522 + palmBaseShiftX, knuckleY: 162 + palmBaseShiftY, baseW: 10.5, tipW: 8 },
        ];

    // Palm outline connecting wrist to outer knuckles and thumb base
    const kOuter = fingerSpecs[isLeft ? 0 : 4];
    const kInner = fingerSpecs[isLeft ? 3 : 1];
    const kThumb = fingerSpecs[isLeft ? 4 : 0];
    const dir = isLeft ? 1 : -1;

    const palmPath = [
      `M ${(kOuter.knuckleX - dir * 13).toFixed(1)} ${kOuter.knuckleY.toFixed(1)}`,
      `Q ${((kOuter.knuckleX + kInner.knuckleX) / 2).toFixed(1)} ${(Math.min(kOuter.knuckleY, kInner.knuckleY) - 10).toFixed(1)} ${(kInner.knuckleX + dir * 14).toFixed(1)} ${kInner.knuckleY.toFixed(1)}`,
      `Q ${(kThumb.knuckleX + dir * 18).toFixed(1)} ${(kThumb.knuckleY - 12).toFixed(1)} ${(wristX + dir * 44).toFixed(1)} ${wristY.toFixed(1)}`,
      `L ${(wristX - dir * 46).toFixed(1)} ${wristY.toFixed(1)}`,
      `Q ${(kOuter.knuckleX - dir * 18).toFixed(1)} ${(kOuter.knuckleY + 48).toFixed(1)} ${(kOuter.knuckleX - dir * 13).toFixed(1)} ${kOuter.knuckleY.toFixed(1)}`,
      'Z',
    ].join(' ');

    return (
      <g opacity={0.76} style={{ pointerEvents: 'none' }}>
        {/* Soft drop shadow for depth above keys */}
        <path
          d={palmPath}
          transform="translate(0, 4)"
          fill="rgba(15, 23, 42, 0.16)"
        />
        <path
          d={palmPath}
          fill="url(#handSkinGrad)"
          stroke="#c98f79"
          strokeWidth={1.1}
        />

        {fingerSpecs.map((f) => {
          const info = FINGER_INFO[f.id];
          const isShiftPinky =
            (isLeft && f.id === 'L_PINKY' && shiftCode === 'ShiftLeft') ||
            (!isLeft && f.id === 'R_PINKY' && shiftCode === 'ShiftRight');
          const isActive = activeFinger === f.id || isShiftPinky;

          let tipX = 0;
          let tipY = 0;
          if (activeFinger === f.id && targetBox) {
            tipX = targetBox.cx;
            tipY = targetBox.cy;
          } else if (isShiftPinky && shiftCode) {
            const sBox = byCode.get(shiftCode);
            tipX = sBox ? sBox.cx : f.knuckleX;
            tipY = sBox ? sBox.cy : f.knuckleY - 60;
          } else {
            const homeBox = byCode.get(HOME_ROW_CODES_BY_FINGER[f.id]);
            tipX = homeBox ? homeBox.cx : f.knuckleX;
            tipY = homeBox ? homeBox.cy : f.knuckleY - 58;
            if (f.id === 'L_THUMB') tipX -= 32;
            if (f.id === 'R_THUMB') tipX += 32;
          }

          const fingerPath = drawTaperedFingerPath(
            f.knuckleX,
            f.knuckleY + 4,
            tipX,
            tipY,
            f.baseW,
            f.tipW
          );

          const angleDeg =
            (Math.atan2(tipY - f.knuckleY, tipX - f.knuckleX) * 180) / Math.PI + 90;
          const midX = (f.knuckleX + tipX) * 0.5;
          const midY = (f.knuckleY + tipY) * 0.5;

          return (
            <g key={f.id}>
              <path
                d={fingerPath}
                fill={isActive ? 'url(#handSkinActiveGrad)' : 'url(#handSkinGrad)'}
                stroke={isActive ? '#0284c7' : '#c98f79'}
                strokeWidth={isActive ? 1.8 : 0.95}
              />
              {/* Subtle mid-knuckle skin crease */}
              <path
                d={`M ${(midX - f.tipW * 0.5).toFixed(1)} ${midY.toFixed(1)} Q ${midX.toFixed(1)} ${(midY + 2).toFixed(1)} ${(midX + f.tipW * 0.5).toFixed(1)} ${midY.toFixed(1)}`}
                fill="none"
                stroke="#be826d"
                strokeWidth={0.8}
                opacity={0.65}
              />
              {/* Fingernail */}
              <ellipse
                cx={tipX}
                cy={tipY}
                rx={f.tipW * 0.62}
                ry={f.tipW * 0.82}
                transform={`rotate(${angleDeg.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)})`}
                fill="#fae6dc"
                stroke="#d6a593"
                strokeWidth={0.7}
              />
              {/* Colored touch-typing dot on knuckle (matching Screenshot 2) */}
              <circle
                cx={f.knuckleX}
                cy={f.knuckleY + 12}
                r={isActive ? 5.4 : 4.2}
                fill={info.colorHex}
                stroke="#ffffff"
                strokeWidth={1.3}
              />
            </g>
          );
        })}
      </g>
    );
  };

  const resolvedLabel =
    activeKeyLabel ?? (activeKeyCode ? KEY_BY_CODE[activeKeyCode]?.qwertyLabel.toUpperCase() : undefined);

  return (
    <div
      className="w-full flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3"
      data-testid="hand-2d-fallback"
    >
      <svg
        viewBox="0 0 640 282"
        className="w-full h-auto max-h-[340px]"
        role="img"
        aria-label="2D color-coded keyboard with translucent anatomical finger guide"
      >
        <defs>
          <linearGradient id="handSkinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f5cbb9" />
            <stop offset="65%" stopColor="#e8ae98" />
            <stop offset="100%" stopColor="#d99680" />
          </linearGradient>
          <linearGradient id="handSkinActiveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde0d2" />
            <stop offset="100%" stopColor="#eab19b" />
          </linearGradient>
        </defs>

        {/* Keyboard Housing Frame */}
        <rect
          x={8}
          y={6}
          width={624}
          height={176}
          rx={10}
          className="fill-slate-200 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-700"
          strokeWidth={1.5}
        />

        {/* Color-Coded Keys */}
        {keys.map((k) => {
          const isPressed = pressedKeyCode === k.code;
          const isTarget = activeKeyCode === k.code || shiftCode === k.code;
          const fillHex = isPressed
            ? '#10b981'
            : isTarget
            ? '#0284c7'
            : k.isModifier || k.code === 'Space'
            ? '#b6bcc4'
            : ZONE_FILL[k.finger];

          return (
            <g key={k.code}>
              <rect
                x={k.x}
                y={k.y}
                width={k.w}
                height={k.h}
                rx={4}
                fill={fillHex}
                stroke={isTarget ? '#ffffff' : '#334155'}
                strokeWidth={isTarget ? 2.2 : 0.9}
              />
              <text
                x={k.x + 6}
                y={k.y + 19}
                fontSize={k.isModifier ? 8.5 : 11}
                fontWeight={isTarget ? 700 : 600}
                fill={isTarget || isPressed ? '#ffffff' : '#0f172a'}
                fontFamily="Inter, system-ui, sans-serif"
              >
                {getKeyDisplayText(k)}
              </text>
            </g>
          );
        })}

        {/* Semi-transparent Realistic Hands Positioned Directly Over Keys */}
        {renderRealisticHand('left')}
        {renderRealisticHand('right')}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: activeFinger ? FINGER_INFO[activeFinger].colorHex : '#64748b' }}
          />
          Active Finger:{' '}
          <strong className="text-slate-900 dark:text-slate-100">
            {activeFinger ? FINGER_INFO[activeFinger].label : 'Home Row Resting'}
          </strong>
        </span>
        {resolvedLabel ? (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Next Key:{' '}
              <strong className="font-mono text-sky-600 dark:text-sky-400">
                {resolvedLabel}
              </strong>
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
};
