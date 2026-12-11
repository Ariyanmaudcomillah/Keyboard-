import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getEffectiveLayoutMap } from '../keyboard-layouts/layouts';
import { KEY_BY_CODE, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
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
  wrongKeyCode?: string | null;
  hasError?: boolean;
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

interface FingerGeom {
  id: FingerId;
  oRoot: [number, number];
  oPip: [number, number];
  oTip: [number, number];
  domeO: [number, number];
  domeI: [number, number];
  iTip: [number, number];
  iPip: [number, number];
  iRoot: [number, number];
  root: [number, number];
  pip: [number, number];
  tip: [number, number];
  ux: number;
  uy: number;
  bW: number;
  pW: number;
  tW: number;
  ridgePath: string;
  creasePath: string;
  mcpCreasePath: string;
  nailTransform: string;
  fullFingerPath: string;
}

const ZONE_GRADIENTS: Record<FingerId, { face: string; lip: string; stroke: string }> = {
  L_PINKY: { face: 'url(#zoneSkyGrad)', lip: '#3a86b3', stroke: '#4fa3d1' },
  L_RING: { face: 'url(#zonePeriwinkleGrad)', lip: '#5a58b0', stroke: '#7472cb' },
  L_MIDDLE: { face: 'url(#zoneMintTealGrad)', lip: '#2d8e7c', stroke: '#45b09c' },
  L_INDEX: { face: 'url(#zoneSageMintGrad)', lip: '#358e61', stroke: '#4fb07f' },
  L_THUMB: { face: 'url(#keyModGrad)', lip: '#94a3b8', stroke: '#cbd5e1' },
  R_THUMB: { face: 'url(#keyModGrad)', lip: '#94a3b8', stroke: '#cbd5e1' },
  R_INDEX: { face: 'url(#zoneSageGreenGrad)', lip: '#378f53', stroke: '#50b06e' },
  R_MIDDLE: { face: 'url(#zoneGoldGrad)', lip: '#b68426', stroke: '#d49f3a' },
  R_RING: { face: 'url(#zoneApricotGrad)', lip: '#b2642d', stroke: '#d17f45' },
  R_PINKY: { face: 'url(#zoneCoralGrad)', lip: '#ad4b52', stroke: '#cc646b' },
};

function computeFingerGeometry(
  fingerId: FingerId,
  pose: FingerPose2D,
  dir: 1 | -1
): FingerGeom {
  const anchor = BASE_FINGER_ANCHORS[fingerId];
  const isThumb = fingerId === 'L_THUMB' || fingerId === 'R_THUMB';
  const rootX = pose.knuckleX;
  const rootY = pose.knuckleY + (isThumb ? 6 : 7);
  const { pipX, pipY, tipX, tipY } = pose;

  const dx1 = pipX - rootX;
  const dy1 = pipY - rootY;
  const len1 = Math.max(1, Math.hypot(dx1, dy1));
  const lnx1 = dy1 / len1;
  const lny1 = -dx1 / len1;

  const dx2 = tipX - pipX;
  const dy2 = tipY - pipY;
  const len2 = Math.max(1, Math.hypot(dx2, dy2));
  const lnx2 = dy2 / len2;
  const lny2 = -dx2 / len2;

  const avgNx = (lnx1 + lnx2) * 0.5;
  const avgNy = (lny1 + lny2) * 0.5;
  const avgLen = Math.max(0.001, Math.hypot(avgNx, avgNy));
  const lnxM = avgNx / avgLen;
  const lnyM = avgNy / avgLen;

  const pressScale = 1 - pose.press * 0.04;
  const bW = anchor.baseHalfW * (isThumb ? 1.05 : 1.04);
  const pW = anchor.pipHalfW;
  const tW = anchor.tipHalfW * pressScale;

  // dir = +1 for left hand, -1 for right hand
  const oNx1 = dir * lnx1;
  const oNy1 = dir * lny1;
  const oNxM = dir * lnxM;
  const oNyM = dir * lnyM;
  const oNx2 = dir * lnx2;
  const oNy2 = dir * lny2;

  const oRoot: [number, number] = [rootX + oNx1 * bW, rootY + oNy1 * bW];
  const iRoot: [number, number] = [rootX - oNx1 * bW, rootY - oNy1 * bW];

  const oPip: [number, number] = [pipX + oNxM * pW, pipY + oNyM * pW];
  const iPip: [number, number] = [pipX - oNxM * pW, pipY - oNyM * pW];

  const oTip: [number, number] = [tipX + oNx2 * tW, tipY + oNy2 * tW];
  const iTip: [number, number] = [tipX - oNx2 * tW, tipY - oNy2 * tW];

  const ux = dx2 / len2;
  const uy = dy2 / len2;
  const domeOffset = tW * 1.28;
  const domeO: [number, number] = [oTip[0] + ux * domeOffset * 0.85, oTip[1] + uy * domeOffset * 0.85];
  const domeI: [number, number] = [iTip[0] + ux * domeOffset * 0.85, iTip[1] + uy * domeOffset * 0.85];

  const ridgePath = [
    `M ${(rootX * 0.82 + pipX * 0.18).toFixed(1)} ${(rootY * 0.82 + pipY * 0.18).toFixed(1)}`,
    `Q ${pipX.toFixed(1)} ${pipY.toFixed(1)} ${(tipX - ux * 5.5).toFixed(1)} ${(tipY - uy * 5.5).toFixed(1)}`,
  ].join(' ');

  const creasePath = [
    `M ${(pipX + oNxM * pW * 0.52).toFixed(1)} ${(pipY + oNyM * pW * 0.52).toFixed(1)}`,
    `Q ${(pipX - ux * 2.5).toFixed(1)} ${(pipY - uy * 2.5).toFixed(1)} ${(pipX - oNxM * pW * 0.52).toFixed(1)} ${(pipY - oNyM * pW * 0.52).toFixed(1)}`,
  ].join(' ');

  const mcpCreasePath = [
    `M ${(rootX + oNx1 * bW * 0.45).toFixed(1)} ${(rootY + oNy1 * bW * 0.45 + 3).toFixed(1)}`,
    `Q ${rootX.toFixed(1)} ${(rootY + 1).toFixed(1)} ${(rootX - oNx1 * bW * 0.45).toFixed(1)} ${(rootY - oNy1 * bW * 0.45 + 3).toFixed(1)}`,
  ].join(' ');

  const angleDeg = (Math.atan2(dy2, dx2) * 180) / Math.PI + 90;
  const nailCx = tipX - ux * (tW * 0.34);
  const nailCy = tipY - uy * (tW * 0.34);
  const nailTransform = `translate(${nailCx.toFixed(1)}, ${nailCy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`;

  // Closed finger loop (used strictly inside clipped skin region for subtle active finger tint)
  const fullFingerPath = [
    `M ${oRoot[0].toFixed(1)} ${oRoot[1].toFixed(1)}`,
    `Q ${oPip[0].toFixed(1)} ${oPip[1].toFixed(1)} ${oTip[0].toFixed(1)} ${oTip[1].toFixed(1)}`,
    `C ${domeO[0].toFixed(1)} ${domeO[1].toFixed(1)}, ${domeI[0].toFixed(1)} ${domeI[1].toFixed(1)}, ${iTip[0].toFixed(1)} ${iTip[1].toFixed(1)}`,
    `Q ${iPip[0].toFixed(1)} ${iPip[1].toFixed(1)} ${iRoot[0].toFixed(1)} ${iRoot[1].toFixed(1)}`,
    'Z',
  ].join(' ');

  return {
    id: fingerId,
    oRoot,
    oPip,
    oTip,
    domeO,
    domeI,
    iTip,
    iPip,
    iRoot,
    root: [rootX, rootY],
    pip: [pipX, pipY],
    tip: [tipX, tipY],
    ux,
    uy,
    bW,
    pW,
    tW,
    ridgePath,
    creasePath,
    mcpCreasePath,
    nailTransform,
    fullFingerPath,
  };
}

function appendFingerContour(
  f: FingerGeom,
  segments: string[]
): void {
  const c1x = f.oRoot[0] * 0.55 + f.oPip[0] * 0.45;
  const c1y = f.oRoot[1] * 0.55 + f.oPip[1] * 0.45;
  const c2x = f.oPip[0] * 0.5 + f.oTip[0] * 0.5;
  const c2y = f.oPip[1] * 0.5 + f.oTip[1] * 0.5;
  const c3x = f.iTip[0] * 0.5 + f.iPip[0] * 0.5;
  const c3y = f.iTip[1] * 0.5 + f.iPip[1] * 0.5;
  const c4x = f.iPip[0] * 0.45 + f.iRoot[0] * 0.55;
  const c4y = f.iPip[1] * 0.45 + f.iRoot[1] * 0.55;

  segments.push(
    `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${(f.oPip[0] * 0.8 + f.oRoot[0] * 0.2).toFixed(1)} ${(f.oPip[1] * 0.8 + f.oRoot[1] * 0.2).toFixed(1)}, ${f.oPip[0].toFixed(1)} ${f.oPip[1].toFixed(1)}`,
    `C ${(f.oPip[0] * 0.45 + f.oTip[0] * 0.55).toFixed(1)} ${(f.oPip[1] * 0.45 + f.oTip[1] * 0.55).toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${f.oTip[0].toFixed(1)} ${f.oTip[1].toFixed(1)}`,
    `C ${f.domeO[0].toFixed(1)} ${f.domeO[1].toFixed(1)}, ${f.domeI[0].toFixed(1)} ${f.domeI[1].toFixed(1)}, ${f.iTip[0].toFixed(1)} ${f.iTip[1].toFixed(1)}`,
    `C ${c3x.toFixed(1)} ${c3y.toFixed(1)}, ${(f.iPip[0] * 0.55 + f.iTip[0] * 0.45).toFixed(1)} ${(f.iPip[1] * 0.55 + f.iTip[1] * 0.45).toFixed(1)}, ${f.iPip[0].toFixed(1)} ${f.iPip[1].toFixed(1)}`,
    `C ${(f.iPip[0] * 0.8 + f.iRoot[0] * 0.2).toFixed(1)} ${(f.iPip[1] * 0.8 + f.iRoot[1] * 0.2).toFixed(1)}, ${c4x.toFixed(1)} ${c4y.toFixed(1)}, ${f.iRoot[0].toFixed(1)} ${f.iRoot[1].toFixed(1)}`
  );
}

/**
 * Generates ONE continuous, closed anatomical hand silhouette path (zero seams or shape cuts)
 * tracing outer wrist -> pinky -> interdigital web -> ring -> web -> middle -> web -> index ->
 * curved thenar saddle -> thumb -> inner palm -> inner wrist -> close.
 */
function buildSeamlessHandPath(
  side: 'left' | 'right',
  fingers: Record<FingerId, FingerPose2D>,
  shift: { dx: number; dy: number }
): { handPath: string; geoms: Record<FingerId, FingerGeom>; webShadows: string[] } {
  const isLeft = side === 'left';
  const dir: 1 | -1 = isLeft ? 1 : -1;

  const pinky = computeFingerGeometry(isLeft ? 'L_PINKY' : 'R_PINKY', fingers[isLeft ? 'L_PINKY' : 'R_PINKY'], dir);
  const ring = computeFingerGeometry(isLeft ? 'L_RING' : 'R_RING', fingers[isLeft ? 'L_RING' : 'R_RING'], dir);
  const middle = computeFingerGeometry(isLeft ? 'L_MIDDLE' : 'R_MIDDLE', fingers[isLeft ? 'L_MIDDLE' : 'R_MIDDLE'], dir);
  const index = computeFingerGeometry(isLeft ? 'L_INDEX' : 'R_INDEX', fingers[isLeft ? 'L_INDEX' : 'R_INDEX'], dir);
  const thumb = computeFingerGeometry(isLeft ? 'L_THUMB' : 'R_THUMB', fingers[isLeft ? 'L_THUMB' : 'R_THUMB'], dir);

  const wristCx = (isLeft ? 214 : 632) + shift.dx * 0.65;
  const wristBottomY = 394;
  const wristOuterX = wristCx - dir * 60;
  const wristInnerX = wristCx + dir * 56;

  const segs: string[] = [
    `M ${wristOuterX.toFixed(1)} ${wristBottomY}`,
    // Outer palm contour curving up smoothly into Pinky outer base
    `C ${(wristOuterX - dir * 14).toFixed(1)} ${(wristBottomY - 62).toFixed(1)}, ${(pinky.oRoot[0] - dir * 13).toFixed(1)} ${(pinky.oRoot[1] + 58).toFixed(1)}, ${pinky.oRoot[0].toFixed(1)} ${pinky.oRoot[1].toFixed(1)}`,
  ];

  // Pinky
  appendFingerContour(pinky, segs);

  // Smooth U-shaped interdigital web: Pinky -> Ring
  const w1x = (pinky.iRoot[0] + ring.oRoot[0]) * 0.5;
  const w1y = Math.max(pinky.iRoot[1], ring.oRoot[1]) + 4.5;
  segs.push(`Q ${w1x.toFixed(1)} ${w1y.toFixed(1)} ${ring.oRoot[0].toFixed(1)} ${ring.oRoot[1].toFixed(1)}`);

  // Ring
  appendFingerContour(ring, segs);

  // Smooth U-shaped interdigital web: Ring -> Middle
  const w2x = (ring.iRoot[0] + middle.oRoot[0]) * 0.5;
  const w2y = Math.max(ring.iRoot[1], middle.oRoot[1]) + 4.5;
  segs.push(`Q ${w2x.toFixed(1)} ${w2y.toFixed(1)} ${middle.oRoot[0].toFixed(1)} ${middle.oRoot[1].toFixed(1)}`);

  // Middle
  appendFingerContour(middle, segs);

  // Smooth U-shaped interdigital web: Middle -> Index
  const w3x = (middle.iRoot[0] + index.oRoot[0]) * 0.5;
  const w3y = Math.max(middle.iRoot[1], index.oRoot[1]) + 5.0;
  segs.push(`Q ${w3x.toFixed(1)} ${w3y.toFixed(1)} ${index.oRoot[0].toFixed(1)} ${index.oRoot[1].toFixed(1)}`);

  // Index
  appendFingerContour(index, segs);

  // Deep anatomical curved thenar saddle: Index inner root -> Thumb upper root (thumb.oRoot)
  const webSaddleX = (index.iRoot[0] + thumb.oRoot[0]) * 0.5 + dir * 2;
  const webSaddleY = index.iRoot[1] * 0.35 + thumb.oRoot[1] * 0.65 + 4;
  segs.push(
    `C ${(index.iRoot[0] + dir * 9).toFixed(1)} ${(index.iRoot[1] + 24).toFixed(1)}, ${webSaddleX.toFixed(1)} ${webSaddleY.toFixed(1)}, ${thumb.oRoot[0].toFixed(1)} ${thumb.oRoot[1].toFixed(1)}`
  );

  // Thumb
  appendFingerContour(thumb, segs);

  // Smooth rounded thenar eminence down to inner wrist
  segs.push(
    `C ${(thumb.iRoot[0] + dir * 8).toFixed(1)} ${(thumb.iRoot[1] + 24).toFixed(1)}, ${(wristInnerX + dir * 10).toFixed(1)} ${(wristBottomY - 52).toFixed(1)}, ${wristInnerX.toFixed(1)} ${wristBottomY}`,
    'Z'
  );

  // Subtle internal shadow valley creases between fingers for crisp 3D depth without hard seams
  const webShadows = [
    `M ${w1x.toFixed(1)} ${(w1y - 2).toFixed(1)} Q ${(w1x - dir * 2).toFixed(1)} ${(w1y + 18).toFixed(1)} ${(w1x - dir * 4).toFixed(1)} ${(w1y + 34).toFixed(1)}`,
    `M ${w2x.toFixed(1)} ${(w2y - 2).toFixed(1)} Q ${(w2x - dir * 1).toFixed(1)} ${(w2y + 20).toFixed(1)} ${(w2x - dir * 2).toFixed(1)} ${(w2y + 38).toFixed(1)}`,
    `M ${w3x.toFixed(1)} ${(w3y - 2).toFixed(1)} Q ${w3x.toFixed(1)} ${(w3y + 20).toFixed(1)} ${(w3x + dir * 2).toFixed(1)} ${(w3y + 38).toFixed(1)}`,
  ];

  const geoms = {
    [pinky.id]: pinky,
    [ring.id]: ring,
    [middle.id]: middle,
    [index.id]: index,
    [thumb.id]: thumb,
  } as Record<FingerId, FingerGeom>;

  return { handPath: segs.join(' '), geoms, webShadows };
}

export const Hand2DFallback: React.FC<InteractiveHandKeyboardProps> = ({
  layoutId = 'en-qwerty',
  customOverrides,
  activeFinger,
  activeKeyCode = null,
  pressedKeyCode = null,
  wrongKeyCode = null,
  hasError = false,
  shiftActive = false,
  shiftRequired = false,
  showHands = true,
  animationsEnabled = true,
  onVirtualKeyClick,
}) => {
  const { keys } = useMemo(() => getKeyboardKeyRects(), []);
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
    if (spec.code === 'Backspace') return { primary: 'Backspace' };
    if (spec.code === 'Tab') return { primary: 'Tab' };
    if (spec.code === 'CapsLock') return { primary: 'Caps Lock' };
    if (spec.code === 'Enter') return { primary: 'Enter' };
    if (spec.code === 'ShiftLeft' || spec.code === 'ShiftRight') return { primary: 'Shift' };
    if (spec.isModifier) return { primary: spec.qwertyLabel };

    const primary = showShifted
      ? mapping?.shift ?? spec.shiftLabel ?? spec.qwertyLabel
      : mapping?.normal ?? spec.qwertyLabel;
    const secondary =
      layoutId === 'en-qwerty' ? mapping?.shift : spec.qwertyLabel.toUpperCase();
    return { primary, secondary };
  };

  const renderHand = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const fingerOrder = isLeft ? LEFT_FINGERS : RIGHT_FINGERS;
    const shift = isLeft ? renderPose.leftShift : renderPose.rightShift;
    const { handPath, geoms, webShadows } = buildSeamlessHandPath(
      side,
      renderPose.fingers,
      shift
    );
    const pivotX = isLeft ? 214 : 632;
    const pivotY = 380;
    const clipId = isLeft ? 'handClipLeft' : 'handClipRight';

    return (
      <g
        key={side}
        mask="url(#wristAlphaFadeMask)"
        transform={`rotate(${shift.tiltDeg.toFixed(2)} ${pivotX} ${pivotY})`}
        style={{ pointerEvents: 'none' }}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={handPath} />
          </clipPath>
        </defs>

        <g opacity={0.82}>
          {/* Outer glowing rim matching professional desktop translucent guide hands */}
          <path
            d={handPath}
            fill="none"
            stroke="#7dd3fc"
            strokeOpacity={0.78}
            strokeWidth={3.2}
            filter="url(#handCyanGlow)"
          />

          {/* Single unbroken anatomical skin silhouette (zero internal cut seams) */}
          <path d={handPath} fill="url(#handSkinGrad)" />
          <path d={handPath} fill="url(#handDorsumSheen)" />

          {/* Internal details clipped strictly within hand contour */}
          <g clipPath={`url(#${clipId})`}>
            {/* Subtle interdigital depth shading */}
            {webShadows.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="#b07867"
                strokeOpacity={0.32}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            ))}

            {fingerOrder.map((fingerId) => {
              const pose = renderPose.fingers[fingerId];
              const g = geoms[fingerId];
              const anchor = BASE_FINGER_ANCHORS[fingerId];
              const nailW = anchor.tipHalfW * 1.14;
              const nailH = anchor.tipHalfW * 1.48;

              return (
                <g key={fingerId}>
                  {/* Active finger luminous cyan or red warning glow inside silhouette */}
                  {pose.isActive ? (
                    <path
                      d={g.fullFingerPath}
                      fill={hasError ? 'url(#errorFingerTintGrad)' : 'url(#activeFingerTintGrad)'}
                      opacity={0.9}
                    />
                  ) : null}

                  {/* Smooth cylindrical finger sheen */}
                  <path
                    d={g.ridgePath}
                    fill="none"
                    stroke="#fff8f5"
                    strokeWidth={anchor.tipHalfW * 0.72}
                    strokeLinecap="round"
                    opacity={0.3}
                  />

                  {/* Natural anatomical PIP & MCP joint crease curves */}
                  <path
                    d={g.creasePath}
                    fill="none"
                    stroke="#b57c6b"
                    strokeWidth={1.1}
                    strokeLinecap="round"
                    opacity={0.38}
                  />
                  <path
                    d={g.mcpCreasePath}
                    fill="none"
                    stroke="#b57c6b"
                    strokeWidth={1.0}
                    strokeLinecap="round"
                    opacity={0.28}
                  />

                  {/* Tapered realistic fingernail */}
                  <g transform={g.nailTransform}>
                    <rect
                      x={-nailW / 2}
                      y={-nailH / 2}
                      width={nailW}
                      height={nailH}
                      rx={nailW * 0.45}
                      fill="url(#fingernailGrad)"
                      stroke="#d5a392"
                      strokeOpacity={0.75}
                      strokeWidth={0.6}
                      opacity={0.95}
                    />
                  </g>
                </g>
              );
            })}
          </g>

          {/* Crisp outer contour highlight */}
          <path
            d={handPath}
            fill="none"
            stroke="#bae6fd"
            strokeOpacity={0.75}
            strokeWidth={1.25}
          />

          {/* Glowing fingertip contact halo over active key */}
          {fingerOrder.map((fingerId) => {
            const pose = renderPose.fingers[fingerId];
            if (!pose.isActive) return null;
            return (
              <g key={`${fingerId}-halo`}>
                <circle
                  cx={pose.tipX}
                  cy={pose.tipY}
                  r={18 + pose.press * 3}
                  fill={hasError ? 'url(#errorTipGlow)' : 'url(#activeTipGlow)'}
                />
                <circle
                  cx={pose.tipX}
                  cy={pose.tipY}
                  r={13.5}
                  fill="none"
                  stroke={hasError ? '#fda4af' : '#bae6fd'}
                  strokeWidth={1.6}
                  strokeOpacity={0.9}
                />
              </g>
            );
          })}
        </g>
      </g>
    );
  };

  return (
    <div
      className="w-full flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-100/80 dark:bg-[#131d2f] px-3 py-2 shadow-sm select-none"
      data-testid="hand-2d-fallback"
    >
      <svg
        viewBox={`0 0 ${KEYBOARD_SVG_WIDTH} ${showHands ? KEYBOARD_SVG_HEIGHT : 260}`}
        className="w-full h-auto max-h-[385px]"
        role="img"
        aria-label="Interactive touch typing keyboard with seamless translucent hands"
      >
        <defs>
          {/* Sleek Dark Desktop Keyboard Frame */}
          <linearGradient id="chassisGradDesktop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b475c" />
            <stop offset="100%" stopColor="#263042" />
          </linearGradient>

          {/* Color-coded finger zone keycap gradients */}
          <linearGradient id="zoneSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#94dbff" />
            <stop offset="100%" stopColor="#6dc4f0" />
          </linearGradient>
          <linearGradient id="zonePeriwinkleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#b4b2fa" />
            <stop offset="100%" stopColor="#8d8be2" />
          </linearGradient>
          <linearGradient id="zoneMintTealGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#89e7d7" />
            <stop offset="100%" stopColor="#5ecbb8" />
          </linearGradient>
          <linearGradient id="zoneSageMintGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#96eab8" />
            <stop offset="100%" stopColor="#68ce95" />
          </linearGradient>
          <linearGradient id="zoneSageGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9beaae" />
            <stop offset="100%" stopColor="#6ccf88" />
          </linearGradient>
          <linearGradient id="zoneGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fddc92" />
            <stop offset="100%" stopColor="#efc05f" />
          </linearGradient>
          <linearGradient id="zoneApricotGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fdc394" />
            <stop offset="100%" stopColor="#ee9e62" />
          </linearGradient>
          <linearGradient id="zoneCoralGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fcb0b4" />
            <stop offset="100%" stopColor="#ec858c" />
          </linearGradient>
          <linearGradient id="keyModGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>

          {/* Active, Pressed, Wrong & Error-Warning Key Gradients */}
          <linearGradient id="keyTargetBlueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id="keyErrorRedGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
          <linearGradient id="keyWrongFlashGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
          <linearGradient id="keyPressedGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>

          {/* Natural translucent warm skin tone */}
          <linearGradient id="handSkinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fbe2d6" />
            <stop offset="48%" stopColor="#ecc0ae" />
            <stop offset="100%" stopColor="#d79b88" />
          </linearGradient>

          <radialGradient id="handDorsumSheen" cx="50%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#fff4ee" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#e5b3a0" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="activeFingerTintGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.62" />
            <stop offset="65%" stopColor="#60a5fa" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="errorFingerTintGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.68" />
            <stop offset="65%" stopColor="#fb7185" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#fda4af" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="activeTipGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="errorTipGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="fingernailGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff8f5" />
            <stop offset="100%" stopColor="#ebccc0" />
          </linearGradient>

          {/* Soft feathered wrist fade-out at bottom */}
          <linearGradient id="wristAlphaFadeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="76%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="93%" stopColor="#ffffff" stopOpacity="0.26" />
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

          <filter id="handCyanGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Clean Distraction-Free Keyboard Chassis Frame (Zero Extra Text Inside) */}
        <rect
          x={KEYBOARD_LAYOUT_METRICS.chassisX}
          y={KEYBOARD_LAYOUT_METRICS.chassisY}
          width={KEYBOARD_LAYOUT_METRICS.chassisW}
          height={KEYBOARD_LAYOUT_METRICS.chassisH}
          rx={14}
          fill="url(#chassisGradDesktop)"
          stroke="#475569"
          strokeWidth={1.6}
        />
        <rect
          x={KEYBOARD_LAYOUT_METRICS.chassisX + 6}
          y={KEYBOARD_LAYOUT_METRICS.chassisY + 5}
          width={KEYBOARD_LAYOUT_METRICS.chassisW - 12}
          height={KEYBOARD_LAYOUT_METRICS.chassisH - 10}
          rx={10}
          fill="#1b2436"
          fillOpacity={0.55}
        />

        {/* Color-Coded Sculpted Keycaps */}
        {keys.map((k) => {
          const { primary, secondary } = getKeyLabels(k);
          const isTarget = activeKeyCode === k.code || shiftCode === k.code;
          const isErrorTarget = hasError && isTarget;
          const isWrongPressed = wrongKeyCode === k.code && !isErrorTarget;
          const isPressed = pressedKeyCode === k.code && !isErrorTarget && !isWrongPressed;
          const pressShift = isPressed || isWrongPressed ? 2.0 : 0;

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

          const zone = ZONE_GRADIENTS[k.finger] ?? ZONE_GRADIENTS.L_THUMB;
          const fillUrl = isErrorTarget
            ? 'url(#keyErrorRedGrad)'
            : isWrongPressed
            ? 'url(#keyWrongFlashGrad)'
            : isPressed
            ? 'url(#keyPressedGreenGrad)'
            : isTarget
            ? 'url(#keyTargetBlueGrad)'
            : k.isModifier
            ? 'url(#keyModGrad)'
            : zone.face;

          const lipColor = isErrorTarget
            ? '#7f1d1d'
            : isWrongPressed
            ? '#881337'
            : isPressed
            ? '#047857'
            : isTarget
            ? '#075985'
            : k.isModifier
            ? '#94a3b8'
            : zone.lip;

          const strokeColor = isErrorTarget
            ? '#fca5a5'
            : isWrongPressed
            ? '#fda4af'
            : isTarget
            ? '#7dd3fc'
            : isPressed
            ? '#34d399'
            : k.isModifier
            ? '#cbd5e1'
            : zone.stroke;

          const darkBgKey = isErrorTarget || isWrongPressed || isTarget || isPressed;

          return (
            <g
              key={k.code}
              role="button"
              tabIndex={-1}
              data-no-ui-sound="true"
              data-key-code={k.code}
              data-key-state={
                isErrorTarget
                  ? 'error'
                  : isWrongPressed
                  ? 'wrong'
                  : isTarget
                  ? 'target'
                  : isPressed
                  ? 'pressed'
                  : 'idle'
              }
              aria-label={`Key ${k.qwertyLabel}${primary ? ` (${primary})` : ''}`}
              onClick={() => onVirtualKeyClick?.(k, outputChar, showShifted)}
              style={{ cursor: onVirtualKeyClick ? 'pointer' : 'default' }}
            >
              {/* Luminous outer highlight ring on target key (Blue normal, Vivid Red on error) */}
              {isErrorTarget ? (
                <rect
                  x={k.x - 3}
                  y={k.y - 3}
                  width={k.w + 6}
                  height={k.h + 6}
                  rx={8}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={3}
                  opacity={0.95}
                />
              ) : isTarget && !isPressed ? (
                <rect
                  x={k.x - 2.5}
                  y={k.y - 2.5}
                  width={k.w + 5}
                  height={k.h + 5}
                  rx={8}
                  fill="none"
                  stroke="#7dd3fc"
                  strokeWidth={2.5}
                  opacity={0.9}
                />
              ) : null}

              {/* Keycap 3D bottom lip */}
              <rect
                x={k.x}
                y={k.y + 2.8}
                width={k.w}
                height={k.h}
                rx={6}
                fill={lipColor}
              />

              {/* Main Keycap face */}
              <rect
                x={k.x}
                y={k.y + pressShift}
                width={k.w}
                height={k.h}
                rx={6}
                fill={fillUrl}
                stroke={strokeColor}
                strokeWidth={darkBgKey ? 1.25 : 0.9}
              />

              {/* Secondary shifted/QWERTY hint top-left */}
              {secondary ? (
                <text
                  x={k.x + 6}
                  y={k.y + 13 + pressShift}
                  fontSize={9}
                  fontWeight={600}
                  fill={darkBgKey ? '#f8fafc' : '#334155'}
                  fontFamily="var(--font-mono), monospace"
                >
                  {secondary}
                </text>
              ) : null}

              {/* Primary key label */}
              {primary ? (
                <text
                  x={k.isModifier ? k.x + 8 : k.cx}
                  y={
                    k.isModifier
                      ? k.y + 24 + pressShift
                      : k.y + (secondary ? 29 : 25) + pressShift
                  }
                  textAnchor={k.isModifier ? 'start' : 'middle'}
                  fontSize={k.isModifier ? 9.5 : primary.length > 2 ? 11 : 14}
                  fontWeight={darkBgKey ? 700 : 650}
                  fill={darkBgKey ? '#ffffff' : '#0f172a'}
                >
                  {primary}
                </text>
              ) : null}

              {/* Home-row tactile bumps on F and J */}
              {k.code === 'KeyF' || k.code === 'KeyJ' ? (
                <rect
                  x={k.cx - 6}
                  y={k.y + k.h - 5.5 + pressShift}
                  width={12}
                  height={2}
                  rx={1}
                  fill={darkBgKey ? '#ffffff' : '#334155'}
                />
              ) : null}
            </g>
          );
        })}

        {/* Smooth Seamless Translucent Anatomical Human Hands */}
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
