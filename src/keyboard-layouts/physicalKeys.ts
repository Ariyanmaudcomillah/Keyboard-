import { FingerId } from '../shared/types';

export interface PhysicalKeySpec {
  code: string;
  qwertyLabel: string;
  shiftLabel?: string;
  row: number; // 0..4
  col: number; // logical column index
  width: number; // relative units (1 = standard key)
  finger: FingerId;
  isModifier?: boolean;
  isHomeRow?: boolean;
}

export const FINGER_INFO: Record<
  FingerId,
  { label: string; shortLabel: string; hand: 'left' | 'right'; colorHex: string; bgClass: string }
> = {
  L_PINKY: {
    label: 'Left Pinky',
    shortLabel: 'L5',
    hand: 'left',
    colorHex: '#e11d48',
    bgClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
  },
  L_RING: {
    label: 'Left Ring',
    shortLabel: 'L4',
    hand: 'left',
    colorHex: '#d97706',
    bgClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
  },
  L_MIDDLE: {
    label: 'Left Middle',
    shortLabel: 'L3',
    hand: 'left',
    colorHex: '#059669',
    bgClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
  },
  L_INDEX: {
    label: 'Left Index',
    shortLabel: 'L2',
    hand: 'left',
    colorHex: '#0284c7',
    bgClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40',
  },
  L_THUMB: {
    label: 'Left Thumb',
    shortLabel: 'L1',
    hand: 'left',
    colorHex: '#64748b',
    bgClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/40',
  },
  R_THUMB: {
    label: 'Right Thumb',
    shortLabel: 'R1',
    hand: 'right',
    colorHex: '#475569',
    bgClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/40',
  },
  R_INDEX: {
    label: 'Right Index',
    shortLabel: 'R2',
    hand: 'right',
    colorHex: '#2563eb',
    bgClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/40',
  },
  R_MIDDLE: {
    label: 'Right Middle',
    shortLabel: 'R3',
    hand: 'right',
    colorHex: '#16a34a',
    bgClass: 'bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/40',
  },
  R_RING: {
    label: 'Right Ring',
    shortLabel: 'R4',
    hand: 'right',
    colorHex: '#ea580c',
    bgClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40',
  },
  R_PINKY: {
    label: 'Right Pinky',
    shortLabel: 'R5',
    hand: 'right',
    colorHex: '#be185d',
    bgClass: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/40',
  },
};

export const PHYSICAL_KEYBOARD_ROWS: PhysicalKeySpec[][] = [
  // Row 0: Number row
  [
    { code: 'Backquote', qwertyLabel: '`', shiftLabel: '~', row: 0, col: 0, width: 1, finger: 'L_PINKY' },
    { code: 'Digit1', qwertyLabel: '1', shiftLabel: '!', row: 0, col: 1, width: 1, finger: 'L_PINKY' },
    { code: 'Digit2', qwertyLabel: '2', shiftLabel: '@', row: 0, col: 2, width: 1, finger: 'L_RING' },
    { code: 'Digit3', qwertyLabel: '3', shiftLabel: '#', row: 0, col: 3, width: 1, finger: 'L_MIDDLE' },
    { code: 'Digit4', qwertyLabel: '4', shiftLabel: '$', row: 0, col: 4, width: 1, finger: 'L_INDEX' },
    { code: 'Digit5', qwertyLabel: '5', shiftLabel: '%', row: 0, col: 5, width: 1, finger: 'L_INDEX' },
    { code: 'Digit6', qwertyLabel: '6', shiftLabel: '^', row: 0, col: 6, width: 1, finger: 'R_INDEX' },
    { code: 'Digit7', qwertyLabel: '7', shiftLabel: '&', row: 0, col: 7, width: 1, finger: 'R_INDEX' },
    { code: 'Digit8', qwertyLabel: '8', shiftLabel: '*', row: 0, col: 8, width: 1, finger: 'R_MIDDLE' },
    { code: 'Digit9', qwertyLabel: '9', shiftLabel: '(', row: 0, col: 9, width: 1, finger: 'R_RING' },
    { code: 'Digit0', qwertyLabel: '0', shiftLabel: ')', row: 0, col: 10, width: 1, finger: 'R_PINKY' },
    { code: 'Minus', qwertyLabel: '-', shiftLabel: '_', row: 0, col: 11, width: 1, finger: 'R_PINKY' },
    { code: 'Equal', qwertyLabel: '=', shiftLabel: '+', row: 0, col: 12, width: 1, finger: 'R_PINKY' },
    { code: 'Backspace', qwertyLabel: 'Backspace', row: 0, col: 13, width: 2, finger: 'R_PINKY', isModifier: true },
  ],
  // Row 1: Top row
  [
    { code: 'Tab', qwertyLabel: 'Tab', row: 1, col: 0, width: 1.5, finger: 'L_PINKY', isModifier: true },
    { code: 'KeyQ', qwertyLabel: 'q', shiftLabel: 'Q', row: 1, col: 1, width: 1, finger: 'L_PINKY' },
    { code: 'KeyW', qwertyLabel: 'w', shiftLabel: 'W', row: 1, col: 2, width: 1, finger: 'L_RING' },
    { code: 'KeyE', qwertyLabel: 'e', shiftLabel: 'E', row: 1, col: 3, width: 1, finger: 'L_MIDDLE' },
    { code: 'KeyR', qwertyLabel: 'r', shiftLabel: 'R', row: 1, col: 4, width: 1, finger: 'L_INDEX' },
    { code: 'KeyT', qwertyLabel: 't', shiftLabel: 'T', row: 1, col: 5, width: 1, finger: 'L_INDEX' },
    { code: 'KeyY', qwertyLabel: 'y', shiftLabel: 'Y', row: 1, col: 6, width: 1, finger: 'R_INDEX' },
    { code: 'KeyU', qwertyLabel: 'u', shiftLabel: 'U', row: 1, col: 7, width: 1, finger: 'R_INDEX' },
    { code: 'KeyI', qwertyLabel: 'i', shiftLabel: 'I', row: 1, col: 8, width: 1, finger: 'R_MIDDLE' },
    { code: 'KeyO', qwertyLabel: 'o', shiftLabel: 'O', row: 1, col: 9, width: 1, finger: 'R_RING' },
    { code: 'KeyP', qwertyLabel: 'p', shiftLabel: 'P', row: 1, col: 10, width: 1, finger: 'R_PINKY' },
    { code: 'BracketLeft', qwertyLabel: '[', shiftLabel: '{', row: 1, col: 11, width: 1, finger: 'R_PINKY' },
    { code: 'BracketRight', qwertyLabel: ']', shiftLabel: '}', row: 1, col: 12, width: 1, finger: 'R_PINKY' },
    { code: 'Backslash', qwertyLabel: '\\', shiftLabel: '|', row: 1, col: 13, width: 1.5, finger: 'R_PINKY' },
  ],
  // Row 2: Home row
  [
    { code: 'CapsLock', qwertyLabel: 'Caps', row: 2, col: 0, width: 1.75, finger: 'L_PINKY', isModifier: true },
    { code: 'KeyA', qwertyLabel: 'a', shiftLabel: 'A', row: 2, col: 1, width: 1, finger: 'L_PINKY', isHomeRow: true },
    { code: 'KeyS', qwertyLabel: 's', shiftLabel: 'S', row: 2, col: 2, width: 1, finger: 'L_RING', isHomeRow: true },
    { code: 'KeyD', qwertyLabel: 'd', shiftLabel: 'D', row: 2, col: 3, width: 1, finger: 'L_MIDDLE', isHomeRow: true },
    { code: 'KeyF', qwertyLabel: 'f', shiftLabel: 'F', row: 2, col: 4, width: 1, finger: 'L_INDEX', isHomeRow: true },
    { code: 'KeyG', qwertyLabel: 'g', shiftLabel: 'G', row: 2, col: 5, width: 1, finger: 'L_INDEX' },
    { code: 'KeyH', qwertyLabel: 'h', shiftLabel: 'H', row: 2, col: 6, width: 1, finger: 'R_INDEX' },
    { code: 'KeyJ', qwertyLabel: 'j', shiftLabel: 'J', row: 2, col: 7, width: 1, finger: 'R_INDEX', isHomeRow: true },
    { code: 'KeyK', qwertyLabel: 'k', shiftLabel: 'K', row: 2, col: 8, width: 1, finger: 'R_MIDDLE', isHomeRow: true },
    { code: 'KeyL', qwertyLabel: 'l', shiftLabel: 'L', row: 2, col: 9, width: 1, finger: 'R_RING', isHomeRow: true },
    { code: 'Semicolon', qwertyLabel: ';', shiftLabel: ':', row: 2, col: 10, width: 1, finger: 'R_PINKY', isHomeRow: true },
    { code: 'Quote', qwertyLabel: "'", shiftLabel: '"', row: 2, col: 11, width: 1, finger: 'R_PINKY' },
    { code: 'Enter', qwertyLabel: 'Enter', row: 2, col: 12, width: 2.25, finger: 'R_PINKY', isModifier: true },
  ],
  // Row 3: Bottom row
  [
    { code: 'ShiftLeft', qwertyLabel: 'Shift', row: 3, col: 0, width: 2.25, finger: 'L_PINKY', isModifier: true },
    { code: 'KeyZ', qwertyLabel: 'z', shiftLabel: 'Z', row: 3, col: 1, width: 1, finger: 'L_PINKY' },
    { code: 'KeyX', qwertyLabel: 'x', shiftLabel: 'X', row: 3, col: 2, width: 1, finger: 'L_RING' },
    { code: 'KeyC', qwertyLabel: 'c', shiftLabel: 'C', row: 3, col: 3, width: 1, finger: 'L_MIDDLE' },
    { code: 'KeyV', qwertyLabel: 'v', shiftLabel: 'V', row: 3, col: 4, width: 1, finger: 'L_INDEX' },
    { code: 'KeyB', qwertyLabel: 'b', shiftLabel: 'B', row: 3, col: 5, width: 1, finger: 'L_INDEX' },
    { code: 'KeyN', qwertyLabel: 'n', shiftLabel: 'N', row: 3, col: 6, width: 1, finger: 'R_INDEX' },
    { code: 'KeyM', qwertyLabel: 'm', shiftLabel: 'M', row: 3, col: 7, width: 1, finger: 'R_INDEX' },
    { code: 'Comma', qwertyLabel: ',', shiftLabel: '<', row: 3, col: 8, width: 1, finger: 'R_MIDDLE' },
    { code: 'Period', qwertyLabel: '.', shiftLabel: '>', row: 3, col: 9, width: 1, finger: 'R_RING' },
    { code: 'Slash', qwertyLabel: '/', shiftLabel: '?', row: 3, col: 10, width: 1, finger: 'R_PINKY' },
    { code: 'ShiftRight', qwertyLabel: 'Shift', row: 3, col: 11, width: 2.75, finger: 'R_PINKY', isModifier: true },
  ],
  // Row 4: Modifier / Space row
  [
    { code: 'ControlLeft', qwertyLabel: 'Ctrl', row: 4, col: 0, width: 1.25, finger: 'L_PINKY', isModifier: true },
    { code: 'MetaLeft', qwertyLabel: 'Win', row: 4, col: 1, width: 1.25, finger: 'L_THUMB', isModifier: true },
    { code: 'AltLeft', qwertyLabel: 'Alt', row: 4, col: 2, width: 1.25, finger: 'L_THUMB', isModifier: true },
    { code: 'Space', qwertyLabel: 'Space', row: 4, col: 3, width: 6.25, finger: 'R_THUMB' },
    { code: 'AltRight', qwertyLabel: 'Alt', row: 4, col: 4, width: 1.25, finger: 'R_THUMB', isModifier: true },
    { code: 'ContextMenu', qwertyLabel: 'Menu', row: 4, col: 5, width: 1.25, finger: 'R_PINKY', isModifier: true },
    { code: 'ControlRight', qwertyLabel: 'Ctrl', row: 4, col: 6, width: 1.25, finger: 'R_PINKY', isModifier: true },
  ],
];

export const ALL_PHYSICAL_KEYS: PhysicalKeySpec[] = PHYSICAL_KEYBOARD_ROWS.flat();

export const KEY_BY_CODE: Record<string, PhysicalKeySpec> = Object.fromEntries(
  ALL_PHYSICAL_KEYS.map((k) => [k.code, k])
);

export const HOME_ROW_CODES_BY_FINGER: Record<FingerId, string> = {
  L_PINKY: 'KeyA',
  L_RING: 'KeyS',
  L_MIDDLE: 'KeyD',
  L_INDEX: 'KeyF',
  L_THUMB: 'Space',
  R_THUMB: 'Space',
  R_INDEX: 'KeyJ',
  R_MIDDLE: 'KeyK',
  R_RING: 'KeyL',
  R_PINKY: 'Semicolon',
};
