import {
  HOME_ROW_CODES_BY_FINGER,
  PHYSICAL_KEYBOARD_ROWS,
  PhysicalKeySpec,
} from '../keyboard-layouts/physicalKeys';
import { FingerId } from '../shared/types';

export interface KeyRect extends PhysicalKeySpec {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export interface FingerPose2D {
  knuckleX: number;
  knuckleY: number;
  pipX: number;
  pipY: number;
  tipX: number;
  tipY: number;
  press: number;
  isActive: boolean;
}

export interface HandPose2D {
  palmShiftX: number;
  palmShiftY: number;
  wristTiltDeg: number;
  fingers: Record<FingerId, FingerPose2D>;
}

export const KEYBOARD_SVG_WIDTH = 860;
export const KEYBOARD_SVG_HEIGHT = 386;

export const KEYBOARD_LAYOUT_METRICS = {
  chassisX: 20,
  chassisY: 8,
  chassisW: 820,
  chassisH: 244,
  topBarH: 0,
  keysStartY: 16,
  unitW: 48,
  gapX: 5.5,
  rowH: 40,
  rowPitch: 45,
} as const;

export const LEFT_FINGERS: FingerId[] = [
  'L_PINKY',
  'L_RING',
  'L_MIDDLE',
  'L_INDEX',
  'L_THUMB',
];

export const RIGHT_FINGERS: FingerId[] = [
  'R_THUMB',
  'R_INDEX',
  'R_MIDDLE',
  'R_RING',
  'R_PINKY',
];

export const ALL_FINGER_IDS: FingerId[] = [...LEFT_FINGERS, ...RIGHT_FINGERS];

interface BaseFingerAnchor {
  side: 'left' | 'right';
  knuckleX: number;
  knuckleY: number;
  baseHalfW: number;
  pipHalfW: number;
  tipHalfW: number;
  bendBiasX: number;
}

export const BASE_FINGER_ANCHORS: Record<FingerId, BaseFingerAnchor> = {
  L_PINKY: {
    side: 'left',
    knuckleX: 138,
    knuckleY: 214,
    baseHalfW: 11.2,
    pipHalfW: 9.6,
    tipHalfW: 8.1,
    bendBiasX: -4.5,
  },
  L_RING: {
    side: 'left',
    knuckleX: 182,
    knuckleY: 196,
    baseHalfW: 12.2,
    pipHalfW: 10.4,
    tipHalfW: 8.6,
    bendBiasX: -2.2,
  },
  L_MIDDLE: {
    side: 'left',
    knuckleX: 228,
    knuckleY: 189,
    baseHalfW: 12.8,
    pipHalfW: 10.9,
    tipHalfW: 9.0,
    bendBiasX: 0,
  },
  L_INDEX: {
    side: 'left',
    knuckleX: 274,
    knuckleY: 197,
    baseHalfW: 13.0,
    pipHalfW: 11.0,
    tipHalfW: 9.1,
    bendBiasX: 3.0,
  },
  L_THUMB: {
    side: 'left',
    knuckleX: 308,
    knuckleY: 262,
    baseHalfW: 17.5,
    pipHalfW: 14.5,
    tipHalfW: 11.6,
    bendBiasX: 15,
  },
  R_THUMB: {
    side: 'right',
    knuckleX: 540,
    knuckleY: 262,
    baseHalfW: 17.5,
    pipHalfW: 14.5,
    tipHalfW: 11.6,
    bendBiasX: -15,
  },
  R_INDEX: {
    side: 'right',
    knuckleX: 568,
    knuckleY: 197,
    baseHalfW: 13.0,
    pipHalfW: 11.0,
    tipHalfW: 9.1,
    bendBiasX: -3.0,
  },
  R_MIDDLE: {
    side: 'right',
    knuckleX: 614,
    knuckleY: 189,
    baseHalfW: 12.8,
    pipHalfW: 10.9,
    tipHalfW: 9.0,
    bendBiasX: 0,
  },
  R_RING: {
    side: 'right',
    knuckleX: 660,
    knuckleY: 196,
    baseHalfW: 12.2,
    pipHalfW: 10.4,
    tipHalfW: 8.6,
    bendBiasX: 2.2,
  },
  R_PINKY: {
    side: 'right',
    knuckleX: 702,
    knuckleY: 214,
    baseHalfW: 11.2,
    pipHalfW: 9.6,
    tipHalfW: 8.1,
    bendBiasX: 4.5,
  },
};

let cachedLayout: { keys: KeyRect[]; byCode: Map<string, KeyRect> } | null = null;

export function getKeyboardKeyRects(): {
  keys: KeyRect[];
  byCode: Map<string, KeyRect>;
} {
  if (cachedLayout) return cachedLayout;
  const keys: KeyRect[] = [];
  const byCode = new Map<string, KeyRect>();
  const { unitW, gapX, rowH, rowPitch, keysStartY } = KEYBOARD_LAYOUT_METRICS;

  PHYSICAL_KEYBOARD_ROWS.forEach((row, rIdx) => {
    const totalUnits = row.reduce((sum, k) => sum + k.width, 0);
    const totalW = totalUnits * unitW + (row.length - 1) * gapX;
    let cursorX = (KEYBOARD_SVG_WIDTH - totalW) / 2;
    const y = keysStartY + rIdx * rowPitch;

    row.forEach((spec) => {
      const w = spec.width * unitW;
      const rect: KeyRect = {
        ...spec,
        x: cursorX,
        y,
        w,
        h: rowH,
        cx: cursorX + w / 2,
        cy: y + rowH / 2,
      };
      keys.push(rect);
      byCode.set(spec.code, rect);
      cursorX += w + gapX;
    });
  });

  cachedLayout = { keys, byCode };
  return cachedLayout;
}

export function resolveOppositeShiftCode(
  targetFinger: FingerId | null | undefined,
  shiftRequired: boolean
): string | null {
  if (!shiftRequired || !targetFinger) return null;
  return targetFinger.startsWith('L_') ? 'ShiftRight' : 'ShiftLeft';
}

export function getHomeTipPoint(
  fingerId: FingerId,
  byCode: Map<string, KeyRect>
): { x: number; y: number } {
  const homeCode = HOME_ROW_CODES_BY_FINGER[fingerId];
  const rect = byCode.get(homeCode);
  if (!rect) {
    const anchor = BASE_FINGER_ANCHORS[fingerId];
    return { x: anchor.knuckleX, y: anchor.knuckleY - 62 };
  }
  if (fingerId === 'L_THUMB') {
    return { x: rect.cx - 64, y: rect.cy + 2 };
  }
  if (fingerId === 'R_THUMB') {
    return { x: rect.cx + 64, y: rect.cy + 2 };
  }
  return { x: rect.cx, y: rect.cy };
}

function computeSideShift(
  side: 'left' | 'right',
  targetKeyCode: string | null | undefined,
  targetFinger: FingerId | null | undefined,
  shiftCode: string | null,
  byCode: Map<string, KeyRect>
): { dx: number; dy: number; tiltDeg: number } {
  const isLeft = side === 'left';
  if (
    targetFinger &&
    targetKeyCode &&
    targetFinger.startsWith(isLeft ? 'L_' : 'R_')
  ) {
    const targetRect = byCode.get(targetKeyCode);
    const homeTip = getHomeTipPoint(targetFinger, byCode);
    if (targetRect) {
      const deltaX = targetRect.cx - homeTip.x;
      const deltaY = targetRect.cy - homeTip.y;
      return {
        dx: deltaX * 0.36,
        dy: deltaY * 0.42,
        tiltDeg: Math.max(-7, Math.min(7, deltaX * 0.045)),
      };
    }
  }

  if (
    shiftCode &&
    ((isLeft && shiftCode === 'ShiftLeft') || (!isLeft && shiftCode === 'ShiftRight'))
  ) {
    const shiftRect = byCode.get(shiftCode);
    const pinkyFinger: FingerId = isLeft ? 'L_PINKY' : 'R_PINKY';
    const pinkyHome = getHomeTipPoint(pinkyFinger, byCode);
    if (shiftRect) {
      const deltaX = shiftRect.cx - pinkyHome.x;
      const deltaY = shiftRect.cy - pinkyHome.y;
      return {
        dx: deltaX * 0.38,
        dy: deltaY * 0.4,
        tiltDeg: Math.max(-7, Math.min(7, deltaX * 0.05)),
      };
    }
  }

  return { dx: 0, dy: 0, tiltDeg: 0 };
}

export function computeTargetHandPose2D(params: {
  targetKeyCode?: string | null;
  targetFinger?: FingerId | null;
  pressedKeyCode?: string | null;
  shiftRequired?: boolean;
}): { leftShift: { dx: number; dy: number; tiltDeg: number }; rightShift: { dx: number; dy: number; tiltDeg: number }; fingers: Record<FingerId, FingerPose2D> } {
  const { byCode } = getKeyboardKeyRects();
  const targetKeyCode = params.targetKeyCode ?? null;
  const targetFinger = params.targetFinger ?? null;
  const pressedKeyCode = params.pressedKeyCode ?? null;
  const shiftCode = resolveOppositeShiftCode(targetFinger, Boolean(params.shiftRequired));

  const leftShift = computeSideShift('left', targetKeyCode, targetFinger, shiftCode, byCode);
  const rightShift = computeSideShift('right', targetKeyCode, targetFinger, shiftCode, byCode);

  const targetRect = targetKeyCode ? byCode.get(targetKeyCode) : undefined;
  const shiftRect = shiftCode ? byCode.get(shiftCode) : undefined;

  const fingers = {} as Record<FingerId, FingerPose2D>;

  for (const id of ALL_FINGER_IDS) {
    const anchor = BASE_FINGER_ANCHORS[id];
    const sideShift = anchor.side === 'left' ? leftShift : rightShift;
    const isShiftPinky =
      (id === 'L_PINKY' && shiftCode === 'ShiftLeft') ||
      (id === 'R_PINKY' && shiftCode === 'ShiftRight');
    const isPrimary = targetFinger === id && Boolean(targetRect);
    const isActive = isPrimary || (isShiftPinky && Boolean(shiftRect));

    const homeTip = getHomeTipPoint(id, byCode);
    let tipX = homeTip.x + sideShift.dx * 0.36;
    let tipY = homeTip.y + sideShift.dy * 0.32;

    if (isPrimary && targetRect) {
      tipX = targetRect.cx;
      tipY = targetRect.cy + (id.endsWith('THUMB') ? 3 : 0);
    } else if (isShiftPinky && shiftRect) {
      tipX = shiftRect.cx;
      tipY = shiftRect.cy;
    }

    const knuckleX = anchor.knuckleX + sideShift.dx;
    const knuckleY = anchor.knuckleY + sideShift.dy;

    const isPressed =
      Boolean(pressedKeyCode) &&
      ((isPrimary && pressedKeyCode === targetKeyCode) ||
        (isShiftPinky && pressedKeyCode === shiftCode) ||
        (pressedKeyCode && byCode.get(pressedKeyCode)?.finger === id));

    const press = isPressed ? 1 : 0;
    const pressOffsetY = press * 3.5;

    // Anatomical finger arch & curl: shorter vertical span increases natural PIP joint arch
    const spanY = Math.max(24, knuckleY - tipY);
    const curlRatio = Math.max(0, Math.min(1, (92 - spanY) / 48));
    const archLift = (isActive ? 6.5 : 3.0) + curlRatio * 4.5;
    const lateralCurl = anchor.bendBiasX * (0.65 + curlRatio * 0.45);

    const midX = knuckleX * 0.44 + tipX * 0.56 + lateralCurl;
    const midY = knuckleY * 0.46 + tipY * 0.54 - archLift + pressOffsetY * 0.55;

    fingers[id] = {
      knuckleX,
      knuckleY,
      pipX: midX,
      pipY: midY,
      tipX,
      tipY: tipY + pressOffsetY,
      press,
      isActive,
    };
  }

  return { leftShift, rightShift, fingers };
}

export function stepPoseTowardsTarget(
  current: ReturnType<typeof computeTargetHandPose2D>,
  target: ReturnType<typeof computeTargetHandPose2D>,
  dtSeconds: number,
  instant = false
): { next: ReturnType<typeof computeTargetHandPose2D>; settled: boolean } {
  if (instant) {
    return { next: target, settled: true };
  }

  const dt = Math.min(0.05, Math.max(0.001, dtSeconds));
  const moveAlpha = 1 - Math.exp(-17 * dt);
  const pressAlpha = 1 - Math.exp(-28 * dt);

  let maxDelta = 0;
  const lerp = (a: number, b: number, alpha: number) => {
    const d = Math.abs(b - a);
    if (d > maxDelta) maxDelta = d;
    return a + (b - a) * alpha;
  };

  const leftShift = {
    dx: lerp(current.leftShift.dx, target.leftShift.dx, moveAlpha),
    dy: lerp(current.leftShift.dy, target.leftShift.dy, moveAlpha),
    tiltDeg: lerp(current.leftShift.tiltDeg, target.leftShift.tiltDeg, moveAlpha),
  };
  const rightShift = {
    dx: lerp(current.rightShift.dx, target.rightShift.dx, moveAlpha),
    dy: lerp(current.rightShift.dy, target.rightShift.dy, moveAlpha),
    tiltDeg: lerp(current.rightShift.tiltDeg, target.rightShift.tiltDeg, moveAlpha),
  };

  const fingers = {} as Record<FingerId, FingerPose2D>;
  for (const id of ALL_FINGER_IDS) {
    const c = current.fingers[id];
    const t = target.fingers[id];
    const dist = Math.hypot(t.tipX - c.tipX, t.tipY - c.tipY);
    // Natural arc lift during lateral/vertical travel so fingers glide like real typing hands
    const liftArc = Math.min(8, dist * 0.14);

    const tipX = lerp(c.tipX, t.tipX, moveAlpha);
    const tipY = lerp(c.tipY, t.tipY, moveAlpha);
    const pipX = lerp(c.pipX, t.pipX, moveAlpha);
    const pipY = lerp(c.pipY, t.pipY - liftArc * 0.45, moveAlpha);

    fingers[id] = {
      knuckleX: lerp(c.knuckleX, t.knuckleX, moveAlpha),
      knuckleY: lerp(c.knuckleY, t.knuckleY, moveAlpha),
      pipX,
      pipY,
      tipX,
      tipY: tipY - liftArc * 0.18,
      press: lerp(c.press, t.press, pressAlpha),
      isActive: t.isActive,
    };
  }

  return {
    next: { leftShift, rightShift, fingers },
    settled: maxDelta < 0.08,
  };
}
