import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KEYBOARD_LAYOUTS } from '../keyboard-layouts/languages';
import { getEffectiveLayoutMap } from '../keyboard-layouts/layouts';
import {
  FINGER_INFO,
  KEY_BY_CODE,
  PhysicalKeySpec,
} from '../keyboard-layouts/physicalKeys';
import { CustomLayoutOverrides, FingerId, LayoutId } from '../shared/types';
import {
  BASE_FINGER_ANCHORS,
  computeTargetHandPose2D,
  FingerPose2D,
  getKeyboardKeyRects,
  KEYBOARD_LAYOUT_METRICS,
  KEYBOARD_SVG_HEIGHT,
  KEYBOARD_SVG_WIDTH,
  KeyRect,
  LEFT_FINGERS,
  resolveOppositeShiftCode,
  RIGHT_FINGERS,
  stepPoseTowardsTarget,
} from './hand2DKinematics';

export interface InteractiveHandKeyboardProps {
  layoutId?: LayoutId;
  customOverrides?: CustomLayoutOverrides;
  activeFinger?: FingerId | null;
  activeKeyCode?: string | null;
  activeKeyLabel?: string;
  pressedKeyCode?: string | null;
  shiftActive?: boolean;
  shiftRequired?: boolean;
  phoneticHint?: string;
  showHands?: boolean;
  animationsEnabled?: boolean;
  onVirtualKeyClick?: (
    spec: PhysicalKeySpec,
    charOutput: string,
    shiftUsed: boolean
  ) => void;
}

function buildSmoothFingerPath(
  fingerId: FingerId,
  pose: FingerPose2D
): { bodyPath: string; ridgePath: string; nailTransform: string; angleDeg: number } {
  const anchor = BASE_FINGER_ANCHORS[fingerId];
  // Anchor slightly inside the palm so finger blends seamlessly with zero joint gap
  const rootX = pose.knuckleX;
  const rootY = pose.knuckleY + 12;
  const { pipX, pipY, tipX, tipY } = pose;

  const dx1 = pipX - rootX;
  const dy1 = pipY - rootY;
  const len1 = Math.max(1, Math.hypot(dx1, dy1));
  const nx1 = -dy1 / len1;
  const ny1 = dx1 / len1;

  const dx2 = tipX - pipX;
  const dy2 = tipY - pipY;
  const len2 = Math.max(1, Math.hypot(dx2, dy2));
  const nx2 = -dy2 / len2;
  const ny2 = dx2 / len2;

  const nxM = (nx1 + nx2) * 0.5;
  const nyM = (ny1 + ny2) * 0.5;
  const normMLen = Math.max(0.001, Math.hypot(nxM, nyM));
  const mNx = nxM / normMLen;
  const mNy = nyM / normMLen;

  const pressScale = 1 - pose.press * 0.04;
  const bW = anchor.baseHalfW;
  const pW = anchor.pipHalfW;
  const tW = anchor.tipHalfW * pressScale;

  const rLx = rootX + nx1 * bW;
  const rLy = rootY + ny1 * bW;
  const rRx = rootX - nx1 * bW;
  const rRy = rootY - ny1 * bW;

  const mLx = pipX + mNx * pW;
  const mLy = pipY + mNy * pW;
  const mRx = pipX - mNx * pW;
  const mRy = pipY - mNy * pW;

  const tLx = tipX + nx2 * tW;
  const tLy = tipY + ny2 * tW;
  const tRx = tipX - nx2 * tW;
  const tRy = tipY - ny2 * tW;

  const ux = dx2 / len2;
  const uy = dy2 / len2;
  const domeOffset = tW * 1.38;
  const domeLx = tLx + ux * domeOffset * 0.72;
  const domeLy = tLy + uy * domeOffset * 0.72;
  const domeRx = tRx + ux * domeOffset * 0.72;
  const domeRy = tRy + uy * domeOffset * 0.72;

  const bodyPath = [
    `M ${rLx.toFixed(1)} ${rLy.toFixed(1)}`,
    `C ${(rLx + dx1 * 0.45).toFixed(1)} ${(rLy + dy1 * 0.45).toFixed(1)}, ${(mLx - dx1 * 0.25).toFixed(1)} ${(mLy - dy1 * 0.25).toFixed(1)}, ${mLx.toFixed(1)} ${mLy.toFixed(1)}`,
    `C ${(mLx + dx2 * 0.45).toFixed(1)} ${(mLy + dy2 * 0.45).toFixed(1)}, ${(tLx - dx2 * 0.2).toFixed(1)} ${(tLy - dy2 * 0.2).toFixed(1)}, ${tLx.toFixed(1)} ${tLy.toFixed(1)}`,
    `C ${domeLx.toFixed(1)} ${domeLy.toFixed(1)}, ${domeRx.toFixed(1)} ${domeRy.toFixed(1)}, ${tRx.toFixed(1)} ${tRy.toFixed(1)}`,
    `C ${(tRx - dx2 * 0.2).toFixed(1)} ${(tRy - dy2 * 0.2).toFixed(1)}, ${(mRx + dx2 * 0.45).toFixed(1)} ${(mRy + dy2 * 0.45).toFixed(1)}, ${mRx.toFixed(1)} ${mRy.toFixed(1)}`,
    `C ${(mRx - dx1 * 0.25).toFixed(1)} ${(mRy - dy1 * 0.25).toFixed(1)}, ${(rRx + dx1 * 0.45).toFixed(1)} ${(rRy + dy1 * 0.45).toFixed(1)}, ${rRx.toFixed(1)} ${rRy.toFixed(1)}`,
    'Z',
  ].join(' ');

  const ridgePath = [
    `M ${(rootX * 0.85 + pipX * 0.15).toFixed(1)} ${(rootY * 0.85 + pipY * 0.15).toFixed(1)}`,
    `Q ${pipX.toFixed(1)} ${pipY.toFixed(1)} ${(tipX - ux * 5).toFixed(1)} ${(tipY - uy * 5).toFixed(1)}`,
  ].join(' ');

  const angleDeg = (Math.atan2(dy2, dx2) * 180) / Math.PI + 90;
  const nailCx = tipX - ux * (tW * 0.36);
  const nailCy = tipY - uy * (tW * 0.36);
  const nailTransform = `translate(${nailCx.toFixed(1)}, ${nailCy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`;

  return { bodyPath, ridgePath, nailTransform, angleDeg };
}

function buildOrganicPalmPath(
  side: 'left' | 'right',
  fingers: Record<FingerId, FingerPose2D>,
  shift: { dx: number; dy: number }
): string {
  const isLeft = side === 'left';
  const pinky = fingers[isLeft ? 'L_PINKY' : 'R_PINKY'];
  const ring = fingers[isLeft ? 'L_RING' : 'R_RING'];
  const middle = fingers[isLeft ? 'L_MIDDLE' : 'R_MIDDLE'];
  const index = fingers[isLeft ? 'L_INDEX' : 'R_INDEX'];
  const thumb = fingers[isLeft ? 'L_THUMB' : 'R_THUMB'];
  const dir = isLeft ? 1 : -1;

  const wristCx = (isLeft ? 216 : 630) + shift.dx * 0.65;
  const wristBottomY = 416;
  const wristInnerX = wristCx + dir * 56;
  const wristOuterX = wristCx - dir * 64;

  const pinkyEdgeX = pinky.knuckleX - dir * 13;
  const pinkyEdgeY = pinky.knuckleY + 12;

  const indexEdgeX = index.knuckleX + dir * 15;
  const indexEdgeY = index.knuckleY + 12;

  const thumbBaseX = thumb.knuckleX + dir * 18;
  const thumbBaseY = thumb.knuckleY + 14;

  const archX = (ring.knuckleX + middle.knuckleX) * 0.5;
  const archY = Math.min(ring.knuckleY, middle.knuckleY) - 6;

  return [
    `M ${wristOuterX.toFixed(1)} ${wristBottomY}`,
    `C ${(wristOuterX - dir * 12).toFixed(1)} 356, ${(pinkyEdgeX - dir * 12).toFixed(1)} ${(pinkyEdgeY + 62).toFixed(1)}, ${pinkyEdgeX.toFixed(1)} ${pinkyEdgeY.toFixed(1)}`,
    `C ${(pinky.knuckleX + dir * 10).toFixed(1)} ${(pinky.knuckleY - 6).toFixed(1)}, ${(archX - dir * 24).toFixed(1)} ${archY.toFixed(1)}, ${indexEdgeX.toFixed(1)} ${indexEdgeY.toFixed(1)}`,
    `C ${(indexEdgeX + dir * 22).toFixed(1)} ${(indexEdgeY + 26).toFixed(1)}, ${(thumbBaseX + dir * 14).toFixed(1)} ${(thumbBaseY - 22).toFixed(1)}, ${thumbBaseX.toFixed(1)} ${thumbBaseY.toFixed(1)}`,
    `C ${(thumbBaseX + dir * 8).toFixed(1)} ${(thumbBaseY + 38).toFixed(1)}, ${(wristInnerX + dir * 16).toFixed(1)} 364, ${wristInnerX.toFixed(1)} ${wristBottomY}`,
    'Z',
  ].join(' ');
}

export const Hand2DFallback: React.FC<InteractiveHandKeyboardProps> = ({
  layoutId = 'en-qwerty',
  customOverrides,
  activeFinger,
  activeKeyCode = null,
  activeKeyLabel,
  pressedKeyCode = null,
  shiftActive = false,
  shiftRequired = false,
  phoneticHint,
  showHands = true,
  animationsEnabled = true,
  onVirtualKeyClick,
}) => {
  const { keys } = useMemo(() => getKeyboardKeyRects(), []);
  const layoutMeta = KEYBOARD_LAYOUTS[layoutId];
  const layoutMap = useMemo(
    () => getEffectiveLayoutMap(layoutId, customOverrides),
    [layoutId, customOverrides]
  );

  const resolvedFinger: FingerId | null = useMemo(() => {
    if (activeFinger) return activeFinger;
    if (activeKeyCode && KEY_BY_CODE[activeKeyCode]) {
      return KEY_BY_CODE[activeKeyCode].finger;
    }
    return null;
  }, [activeFinger, activeKeyCode]);

  const targetPose = useMemo(
    () =>
      computeTargetHandPose2D({
        targetKeyCode: activeKeyCode,
        targetFinger: resolvedFinger,
        pressedKeyCode,
        shiftRequired,
      }),
    [activeKeyCode, resolvedFinger, pressedKeyCode, shiftRequired]
  );

  const [renderPose, setRenderPose] = useState(() => targetPose);
  const currentPoseRef = useRef(targetPose);
  const targetPoseRef = useRef(targetPose);
  targetPoseRef.current = targetPose;

  useEffect(() => {
    if (!showHands) return;
    if (!animationsEnabled) {
      currentPoseRef.current = targetPoseRef.current;
      setRenderPose(targetPoseRef.current);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const { next, settled } = stepPoseTowardsTarget(
        currentPoseRef.current,
        targetPoseRef.current,
        dt,
        false
      );
      currentPoseRef.current = next;
      setRenderPose(next);
      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [targetPose, animationsEnabled, showHands]);

  const showShifted = shiftActive || shiftRequired;
  const shiftCode = resolveOppositeShiftCode(resolvedFinger, Boolean(shiftRequired));

  const getKeyLabels = (spec: KeyRect): { primary: string; secondary?: string } => {
    const mapping = layoutMap[spec.code];
    if (spec.code === 'Space') return { primary: '' };
    if (spec.code === 'Backspace') return { primary: 'delete' };
    if (spec.code === 'Tab') return { primary: 'tab' };
    if (spec.code === 'CapsLock') return { primary: 'caps lock' };
    if (spec.code === 'Enter') return { primary: 'return' };
    if (spec.code === 'ShiftLeft' || spec.code === 'ShiftRight') return { primary: 'shift' };
    if (spec.isModifier) return { primary: spec.qwertyLabel.toLowerCase() };

    const primary = showShifted
      ? mapping?.shift ?? spec.shiftLabel ?? spec.qwertyLabel
      : mapping?.normal ?? spec.qwertyLabel;
    const secondary =
      layoutId === 'en-qwerty' ? mapping?.shift : spec.qwertyLabel.toUpperCase();
    return { primary, secondary };
  };

  const resolvedTargetLabel =
    activeKeyLabel ??
    (activeKeyCode
      ? getKeyLabels(
          keys.find((k) => k.code === activeKeyCode) ?? (KEY_BY_CODE[activeKeyCode] as KeyRect)
        ).primary || KEY_BY_CODE[activeKeyCode]?.qwertyLabel.toUpperCase()
      : undefined);

  const renderHand = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const fingerOrder = isLeft ? LEFT_FINGERS : RIGHT_FINGERS;
    const shift = isLeft ? renderPose.leftShift : renderPose.rightShift;
    const palmPath = buildOrganicPalmPath(side, renderPose.fingers, shift);
    const pivotX = isLeft ? 216 : 630;
    const pivotY = 395;

    return (
      <g
        key={side}
        mask="url(#wristAlphaFadeMask)"
        transform={`rotate(${shift.tiltDeg.toFixed(2)} ${pivotX} ${pivotY})`}
        style={{ pointerEvents: 'none' }}
      >
        <g opacity={0.64} filter="url(#handSoftShadow)">
          {/* Subtle outer rim shadow behind unified palm & fingers */}
          <path d={palmPath} fill="#d7a08e" />
          {fingerOrder.map((fingerId) => {
            const pose = renderPose.fingers[fingerId];
            const { bodyPath } = buildSmoothFingerPath(fingerId, pose);
            return (
              <path
                key={`${fingerId}-edge`}
                d={bodyPath}
                fill="none"
                stroke="#bf826e"
                strokeOpacity={0.28}
                strokeWidth={2}
              />
            );
          })}

          {/* Continuous seamless fingers rendered into unified skin layer */}
          {fingerOrder.map((fingerId) => {
            const pose = renderPose.fingers[fingerId];
            const anchor = BASE_FINGER_ANCHORS[fingerId];
            const { bodyPath, ridgePath, nailTransform } = buildSmoothFingerPath(
              fingerId,
              pose
            );
            const nailW = anchor.tipHalfW * 1.12;
            const nailH = anchor.tipHalfW * 1.46;

            return (
              <g key={fingerId}>
                {/* Subtle press aura on target key */}
                {pose.isActive ? (
                  <circle
                    cx={pose.tipX}
                    cy={pose.tipY}
                    r={18 + pose.press * 4}
                    fill="url(#activeTipGlow)"
                    opacity={0.75}
                  />
                ) : null}

                {/* Smooth continuous finger body (no harsh inner junction border) */}
                <path
                  d={bodyPath}
                  fill="url(#handFingerGrad)"
                />

                {/* Soft translucent cyan-blue highlight along active finger (typing.com style) */}
                {pose.isActive ? (
                  <path
                    d={bodyPath}
                    fill="url(#activeFingerTintGrad)"
                    opacity={0.82}
                  />
                ) : null}

                {/* Soft cylindrical highlight down finger ridge */}
                <path
                  d={ridgePath}
                  fill="none"
                  stroke="#fff5f0"
                  strokeWidth={anchor.tipHalfW * 0.72}
                  strokeLinecap="round"
                  opacity={0.26}
                />

                {/* Realistic curved fingernail */}
                <g transform={nailTransform}>
                  <rect
                    x={-nailW / 2}
                    y={-nailH / 2}
                    width={nailW}
                    height={nailH}
                    rx={nailW * 0.45}
                    fill="url(#fingernailGrad)"
                    stroke="#d8ab9a"
                    strokeOpacity={0.65}
                    strokeWidth={0.55}
                    opacity={0.92}
                  />
                </g>
              </g>
            );
          })}

          {/* Seamless sculpted palm blended smoothly over finger roots (zero seam line!) */}
          <path d={palmPath} fill="url(#handPalmGrad)" />
          <path d={palmPath} fill="url(#handDorsumSheen)" />
        </g>
      </g>
    );
  };

  return (
    <div
      className="w-full flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 shadow-sm select-none"
      data-testid="hand-2d-fallback"
    >
      <svg
        viewBox={`0 0 ${KEYBOARD_SVG_WIDTH} ${showHands ? KEYBOARD_SVG_HEIGHT : 284}`}
        className="w-full h-auto max-h-[370px]"
        role="img"
        aria-label="Interactive typing keyboard with smooth translucent anatomical hands"
      >
        <defs>
          {/* Keyboard chassis & keycap gradients */}
          <linearGradient id="chassisGradLight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#edf1f5" />
            <stop offset="100%" stopColor="#dfe5ec" />
          </linearGradient>

          <linearGradient id="keyWhiteGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>

          <linearGradient id="keyModGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f4f6f9" />
            <stop offset="100%" stopColor="#e8edf3" />
          </linearGradient>

          <linearGradient id="keyTargetBlueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2691ff" />
            <stop offset="100%" stopColor="#0e72e5" />
          </linearGradient>

          <linearGradient id="keyPressedGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>

          {/* Smooth natural skin tone gradients */}
          <linearGradient id="handPalmGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f4cfc2" />
            <stop offset="48%" stopColor="#e6b6a5" />
            <stop offset="100%" stopColor="#d7a08e" />
          </linearGradient>

          <linearGradient id="handFingerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f6d5c8" />
            <stop offset="60%" stopColor="#e9bba9" />
            <stop offset="100%" stopColor="#db9f8c" />
          </linearGradient>

          <radialGradient id="handDorsumSheen" cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#fff3ed" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#e5b3a0" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="activeFingerTintGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#60a5fa" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="activeTipGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="fingernailGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff7f4" />
            <stop offset="100%" stopColor="#ecd0c4" />
          </linearGradient>

          {/* Soft feathered wrist fade-out at bottom (typing.com signature look) */}
          <linearGradient id="wristAlphaFadeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="76%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="93%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id="wristAlphaFadeMask">
            <rect
              x={0}
              y={0}
              width={KEYBOARD_SVG_WIDTH}
              height={KEYBOARD_SVG_HEIGHT}
              fill="url(#wristAlphaFadeGrad)"
            />
          </mask>

          <filter id="handSoftShadow" x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow
              dx="0"
              dy="4"
              stdDeviation="4.5"
              floodColor="#0f172a"
              floodOpacity="0.16"
            />
          </filter>
        </defs>

        {/* Keyboard Chassis Frame */}
        <rect
          x={KEYBOARD_LAYOUT_METRICS.chassisX}
          y={KEYBOARD_LAYOUT_METRICS.chassisY}
          width={KEYBOARD_LAYOUT_METRICS.chassisW}
          height={KEYBOARD_LAYOUT_METRICS.chassisH}
          rx={14}
          fill="url(#chassisGradLight)"
          className="dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
          strokeWidth={1.4}
        />

        {/* Subtle Inner Top Bar Inside Keyboard Chassis */}
        <text
          x={38}
          y={28}
          fontSize={11}
          fontWeight={600}
          className="fill-slate-600 dark:fill-slate-300"
        >
          {layoutMeta.name}
          {phoneticHint ? `  ·  Type: ${phoneticHint}` : ''}
        </text>
        <text
          x={822}
          y={28}
          textAnchor="end"
          fontSize={11}
          fontWeight={600}
          className="fill-slate-500 dark:fill-slate-400"
        >
          {resolvedFinger ? FINGER_INFO[resolvedFinger].label : 'Home Row Resting'}
          {resolvedTargetLabel ? ` · Key ${resolvedTargetLabel}` : ''}
        </text>

        {/* Sculpted Keys */}
        {keys.map((k) => {
          const { primary, secondary } = getKeyLabels(k);
          const isPressed = pressedKeyCode === k.code;
          const isTarget = activeKeyCode === k.code || shiftCode === k.code;
          const pressShift = isPressed ? 2.2 : 0;

          const outputChar =
            k.code === 'Space'
              ? ' '
              : k.code === 'Enter'
              ? '\n'
              : k.code === 'Backspace'
              ? 'Backspace'
              : layoutMap[k.code]
              ? showShifted
                ? layoutMap[k.code].shift ?? k.shiftLabel ?? k.qwertyLabel
                : layoutMap[k.code].normal ?? k.qwertyLabel
              : k.qwertyLabel;

          const fillUrl = isPressed
            ? 'url(#keyPressedGreenGrad)'
            : isTarget
            ? 'url(#keyTargetBlueGrad)'
            : k.isModifier
            ? 'url(#keyModGrad)'
            : 'url(#keyWhiteGrad)';

          return (
            <g
              key={k.code}
              role="button"
              tabIndex={-1}
              aria-label={`Key ${k.qwertyLabel}${primary ? ` (${primary})` : ''}`}
              onClick={() => onVirtualKeyClick?.(k, outputChar, showShifted)}
              style={{ cursor: onVirtualKeyClick ? 'pointer' : 'default' }}
            >
              {/* Soft outer highlight ring on active target key */}
              {isTarget && !isPressed ? (
                <rect
                  x={k.x - 2.5}
                  y={k.y - 2.5}
                  width={k.w + 5}
                  height={k.h + 5}
                  rx={8}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={2.2}
                  opacity={0.75}
                />
              ) : null}

              {/* Keycap 3D bottom lip */}
              <rect
                x={k.x}
                y={k.y + 2.5}
                width={k.w}
                height={k.h}
                rx={6}
                fill={
                  isPressed
                    ? '#047857'
                    : isTarget
                    ? '#0b5cc2'
                    : '#c6cfd9'
                }
              />

              {/* Main Keycap face */}
              <rect
                x={k.x}
                y={k.y + pressShift}
                width={k.w}
                height={k.h}
                rx={6}
                fill={fillUrl}
                stroke={
                  isTarget || isPressed ? '#0284c7' : '#d2dae3'
                }
                strokeWidth={0.9}
              />

              {/* Secondary shifted/QWERTY hint top-left */}
              {secondary ? (
                <text
                  x={k.x + 6}
                  y={k.y + 13 + pressShift}
                  fontSize={9}
                  fontWeight={500}
                  fill={isTarget || isPressed ? '#e0f2fe' : '#64748b'}
                  fontFamily="var(--font-mono), monospace"
                >
                  {secondary}
                </text>
              ) : null}

              {/* Primary key label */}
              {primary ? (
                <text
                  x={k.isModifier ? k.x + 8 : k.cx}
                  y={k.isModifier ? k.y + 25 + pressShift : k.y + (secondary ? 29 : 25) + pressShift}
                  textAnchor={k.isModifier ? 'start' : 'middle'}
                  fontSize={k.isModifier ? 9.5 : primary.length > 2 ? 11 : 14}
                  fontWeight={isTarget || isPressed ? 700 : 600}
                  fill={
                    isTarget || isPressed
                      ? '#ffffff'
                      : k.isModifier
                      ? '#475569'
                      : '#1e293b'
                  }
                >
                  {primary}
                </text>
              ) : null}

              {/* Home-row tactile bumps on F and J */}
              {k.code === 'KeyF' || k.code === 'KeyJ' ? (
                <rect
                  x={k.cx - 6}
                  y={k.y + k.h - 5 + pressShift}
                  width={12}
                  height={2}
                  rx={1}
                  fill={isTarget || isPressed ? '#ffffff' : '#94a3b8'}
                />
              ) : null}
            </g>
          );
        })}

        {/* Smooth Translucent Anatomical Human Hands Overlaid on Keyboard */}
        {showHands ? (
          <>
            {renderHand('left')}
            {renderHand('right')}
          </>
        ) : null}
      </svg>
    </div>
  );
};

export const InteractiveHandKeyboard = Hand2DFallback;
