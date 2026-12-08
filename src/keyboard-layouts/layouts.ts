import { CustomLayoutOverrides, FingerId, LayoutId } from '../shared/types';
import { ALL_PHYSICAL_KEYS, KEY_BY_CODE, PhysicalKeySpec } from './physicalKeys';

export interface KeyDisplayMapping {
  normal: string;
  shift: string;
  subLabel?: string;
}

export type LayoutKeyMap = Record<string, KeyDisplayMapping>;

// 1. English QWERTY
const EN_QWERTY_MAP: LayoutKeyMap = Object.fromEntries(
  ALL_PHYSICAL_KEYS.filter((k) => !k.isModifier && k.code !== 'Space').map((k) => [
    k.code,
    { normal: k.qwertyLabel, shift: k.shiftLabel ?? k.qwertyLabel.toUpperCase() },
  ])
);

// 2. Bangla Phonetic display map (each key shows its primary phonetic output + Roman keycap hint)
const BN_PHONETIC_MAP: LayoutKeyMap = {
  Digit1: { normal: '১', shift: '!' },
  Digit2: { normal: '২', shift: '@' },
  Digit3: { normal: '৩', shift: '#' },
  Digit4: { normal: '৪', shift: '৳' },
  Digit5: { normal: '৫', shift: '%' },
  Digit6: { normal: '৬', shift: '^' },
  Digit7: { normal: '৭', shift: 'ঁ' },
  Digit8: { normal: '৮', shift: '*' },
  Digit9: { normal: '৯', shift: '(' },
  Digit0: { normal: '০', shift: ')' },
  Minus: { normal: '-', shift: '_' },
  Equal: { normal: '=', shift: '্' },

  KeyQ: { normal: 'ক', shift: 'খ' },
  KeyW: { normal: 'ও', shift: 'ঐ' },
  KeyE: { normal: 'এ', shift: 'ে' },
  KeyR: { normal: 'র', shift: 'ড়' },
  KeyT: { normal: 'ট', shift: 'ত' },
  KeyY: { normal: 'য়', shift: 'য' },
  KeyU: { normal: 'উ', shift: 'ঊ' },
  KeyI: { normal: 'ই', shift: 'ঈ' },
  KeyO: { normal: 'অ', shift: 'ও' },
  KeyP: { normal: 'প', shift: 'ফ' },
  BracketLeft: { normal: '[', shift: '{' },
  BracketRight: { normal: ']', shift: '}' },

  KeyA: { normal: 'আ', shift: 'অ' },
  KeyS: { normal: 'স', shift: 'শ' },
  KeyD: { normal: 'ড', shift: 'দ' },
  KeyF: { normal: 'ফ', shift: 'ঋ' },
  KeyG: { normal: 'গ', shift: 'ঘ' },
  KeyH: { normal: 'হ', shift: 'ঃ' },
  KeyJ: { normal: 'জ', shift: 'ঝ' },
  KeyK: { normal: 'ক', shift: 'খ' },
  KeyL: { normal: 'ল', shift: 'ং' },
  Semicolon: { normal: ';', shift: ':' },
  Quote: { normal: "'", shift: '"' },

  KeyZ: { normal: 'য', shift: '্য' },
  KeyX: { normal: 'ক্স', shift: 'ক্ষ' },
  KeyC: { normal: 'চ', shift: 'ছ' },
  KeyV: { normal: 'ভ', shift: 'ঢ়' },
  KeyB: { normal: 'ব', shift: 'ভ' },
  KeyN: { normal: 'ন', shift: 'ণ' },
  KeyM: { normal: 'ম', shift: 'ঙ' },
  Comma: { normal: ',', shift: '<' },
  Period: { normal: '।', shift: '.' },
  Slash: { normal: '/', shift: '?' },
};

// 3. Bangla Fixed (Bijoy-Style Configurable) - documented standard desktop fixed-key layout style
export const BN_BIJOY_STYLE_DEFAULT_MAP: LayoutKeyMap = {
  Digit1: { normal: '১', shift: '!' },
  Digit2: { normal: '২', shift: '@' },
  Digit3: { normal: '৩', shift: '#' },
  Digit4: { normal: '৪', shift: '৳' },
  Digit5: { normal: '৫', shift: '%' },
  Digit6: { normal: '৬', shift: '^' },
  Digit7: { normal: '৭', shift: 'ঁ' },
  Digit8: { normal: '৮', shift: '*' },
  Digit9: { normal: '৯', shift: '(' },
  Digit0: { normal: '০', shift: ')' },
  Minus: { normal: '-', shift: '_' },
  Equal: { normal: '=', shift: '+' },

  KeyQ: { normal: 'ঙ', shift: 'ং' },
  KeyW: { normal: 'য', shift: 'য়' },
  KeyE: { normal: 'ড', shift: 'ঢ' },
  KeyR: { normal: 'প', shift: 'ফ' },
  KeyT: { normal: 'ট', shift: 'ঠ' },
  KeyY: { normal: 'চ', shift: 'ছ' },
  KeyU: { normal: 'জ', shift: 'ঝ' },
  KeyI: { normal: 'হ', shift: 'ঞ' },
  KeyO: { normal: 'গ', shift: 'ঘ' },
  KeyP: { normal: 'ড়', shift: 'ঢ়' },
  BracketLeft: { normal: '[', shift: '{' },
  BracketRight: { normal: ']', shift: '}' },

  KeyA: { normal: 'ৃ', shift: 'র্' },
  KeyS: { normal: 'ু', shift: 'ূ' },
  KeyD: { normal: 'ি', shift: 'ী' },
  KeyF: { normal: 'া', shift: 'অ' },
  KeyG: { normal: '্', shift: '।' },
  KeyH: { normal: 'ব', shift: 'ভ' },
  KeyJ: { normal: 'ক', shift: 'খ' },
  KeyK: { normal: 'ত', shift: 'থ' },
  KeyL: { normal: 'দ', shift: 'ধ' },
  Semicolon: { normal: ';', shift: ':' },
  Quote: { normal: "'", shift: '"' },

  KeyZ: { normal: '্র', shift: '্য' },
  KeyX: { normal: 'ও', shift: 'ৌ' },
  KeyC: { normal: 'ে', shift: 'ৈ' },
  KeyV: { normal: 'র', shift: 'ল' },
  KeyB: { normal: 'ন', shift: 'ণ' },
  KeyN: { normal: 'স', shift: 'ষ' },
  KeyM: { normal: 'ম', shift: 'শ' },
  Comma: { normal: ',', shift: 'ঃ' },
  Period: { normal: '।', shift: '.' },
  Slash: { normal: '/', shift: '?' },
};

// 4. Arabic 101 Standard
const AR_101_MAP: LayoutKeyMap = {
  Backquote: { normal: 'ذ', shift: 'ّ' },
  Digit1: { normal: '1', shift: '!' },
  Digit2: { normal: '2', shift: '@' },
  Digit3: { normal: '3', shift: '#' },
  Digit4: { normal: '4', shift: '$' },
  Digit5: { normal: '5', shift: '%' },
  Digit6: { normal: '6', shift: '^' },
  Digit7: { normal: '7', shift: '&' },
  Digit8: { normal: '8', shift: '*' },
  Digit9: { normal: '9', shift: ')' },
  Digit0: { normal: '0', shift: '(' },
  Minus: { normal: '-', shift: '_' },
  Equal: { normal: '=', shift: '+' },

  KeyQ: { normal: 'ض', shift: 'َ' },
  KeyW: { normal: 'ص', shift: 'ً' },
  KeyE: { normal: 'ث', shift: 'ُ' },
  KeyR: { normal: 'ق', shift: 'ٌ' },
  KeyT: { normal: 'ف', shift: 'لإ' },
  KeyY: { normal: 'غ', shift: 'إ' },
  KeyU: { normal: 'ع', shift: '‘' },
  KeyI: { normal: 'ه', shift: '÷' },
  KeyO: { normal: 'خ', shift: '×' },
  KeyP: { normal: 'ح', shift: '؛' },
  BracketLeft: { normal: 'ج', shift: '<' },
  BracketRight: { normal: 'د', shift: '>' },

  KeyA: { normal: 'ش', shift: 'ِ' },
  KeyS: { normal: 'س', shift: 'ٍ' },
  KeyD: { normal: 'ي', shift: ']' },
  KeyF: { normal: 'ب', shift: '[' },
  KeyG: { normal: 'ل', shift: 'لأ' },
  KeyH: { normal: 'ا', shift: 'أ' },
  KeyJ: { normal: 'ت', shift: 'ـ' },
  KeyK: { normal: 'ن', shift: '،' },
  KeyL: { normal: 'م', shift: '/' },
  Semicolon: { normal: 'ك', shift: ':' },
  Quote: { normal: 'ط', shift: '"' },

  KeyZ: { normal: 'ئ', shift: '~' },
  KeyX: { normal: 'ء', shift: 'ْ' },
  KeyC: { normal: 'ؤ', shift: '}' },
  KeyV: { normal: 'ر', shift: '{' },
  KeyB: { normal: 'لا', shift: 'لآ' },
  KeyN: { normal: 'ى', shift: 'آ' },
  KeyM: { normal: 'ة', shift: '’' },
  Comma: { normal: 'و', shift: ',' },
  Period: { normal: 'ز', shift: '.' },
  Slash: { normal: 'ظ', shift: '؟' },
};

// 5. Urdu Phonetic
const UR_PHONETIC_MAP: LayoutKeyMap = {
  Digit1: { normal: '۱', shift: '!' },
  Digit2: { normal: '۲', shift: '@' },
  Digit3: { normal: '۳', shift: '#' },
  Digit4: { normal: '۴', shift: '$' },
  Digit5: { normal: '۵', shift: '%' },
  Digit6: { normal: '۶', shift: '^' },
  Digit7: { normal: '۷', shift: '&' },
  Digit8: { normal: '۸', shift: '*' },
  Digit9: { normal: '۹', shift: ')' },
  Digit0: { normal: '۰', shift: '(' },
  Minus: { normal: '-', shift: '_' },
  Equal: { normal: '=', shift: '+' },

  KeyQ: { normal: 'ق', shift: 'ْ' },
  KeyW: { normal: 'و', shift: 'ؤ' },
  KeyE: { normal: 'ع', shift: 'ء' },
  KeyR: { normal: 'ر', shift: 'ڑ' },
  KeyT: { normal: 'ت', shift: 'ٹ' },
  KeyY: { normal: 'ے', shift: 'ئ' },
  KeyU: { normal: 'ئ', shift: 'ُ' },
  KeyI: { normal: 'ی', shift: 'ِ' },
  KeyO: { normal: 'ہ', shift: 'ۃ' },
  KeyP: { normal: 'پ', shift: 'ُ' },
  BracketLeft: { normal: '[', shift: '{' },
  BracketRight: { normal: ']', shift: '}' },

  KeyA: { normal: 'ا', shift: 'آ' },
  KeyS: { normal: 'س', shift: 'ص' },
  KeyD: { normal: 'د', shift: 'ڈ' },
  KeyF: { normal: 'ف', shift: 'َ' },
  KeyG: { normal: 'گ', shift: 'غ' },
  KeyH: { normal: 'ح', shift: 'ھ' },
  KeyJ: { normal: 'ج', shift: 'ض' },
  KeyK: { normal: 'ک', shift: 'خ' },
  KeyL: { normal: 'ل', shift: 'ّ' },
  Semicolon: { normal: '؛', shift: ':' },
  Quote: { normal: "'", shift: '"' },

  KeyZ: { normal: 'ز', shift: 'ذ' },
  KeyX: { normal: 'ش', shift: 'ژ' },
  KeyC: { normal: 'چ', shift: 'ث' },
  KeyV: { normal: 'ط', shift: 'ظ' },
  KeyB: { normal: 'ب', shift: 'بھ' },
  KeyN: { normal: 'ن', shift: 'ں' },
  KeyM: { normal: 'م', shift: 'ٔ' },
  Comma: { normal: '،', shift: '<' },
  Period: { normal: '۔', shift: '.' },
  Slash: { normal: '/', shift: '؟' },
};

const BASE_LAYOUT_MAPS: Record<LayoutId, LayoutKeyMap> = {
  'en-qwerty': EN_QWERTY_MAP,
  'bn-phonetic': BN_PHONETIC_MAP,
  'bn-bijoy-style': BN_BIJOY_STYLE_DEFAULT_MAP,
  'ar-101': AR_101_MAP,
  'ur-phonetic': UR_PHONETIC_MAP,
};

export function getEffectiveLayoutMap(
  layoutId: LayoutId,
  customOverrides?: CustomLayoutOverrides
): LayoutKeyMap {
  const base = BASE_LAYOUT_MAPS[layoutId] ?? EN_QWERTY_MAP;
  const overrides = customOverrides?.[layoutId];
  if (!overrides) return base;

  const merged: LayoutKeyMap = { ...base };
  for (const [code, entry] of Object.entries(overrides)) {
    if (!merged[code]) continue;
    merged[code] = {
      normal: entry.normal ?? merged[code].normal,
      shift: entry.shift ?? merged[code].shift,
    };
  }
  return merged;
}

export interface KeyHint {
  code: string;
  shiftRequired: boolean;
  fingerId: FingerId;
  keySpec: PhysicalKeySpec;
  displayLabel: string;
  phoneticHint?: string;
}

const PHONETIC_REVERSE_HINTS: Record<string, { code: string; shift: boolean; hint: string }> = {
  'অ': { code: 'KeyO', shift: true, hint: 'Shift+O' },
  'আ': { code: 'KeyA', shift: false, hint: 'a' },
  'া': { code: 'KeyA', shift: false, hint: 'a' },
  'ই': { code: 'KeyI', shift: false, hint: 'i' },
  'ি': { code: 'KeyI', shift: false, hint: 'i' },
  'ঈ': { code: 'KeyI', shift: true, hint: 'Shift+I' },
  'ী': { code: 'KeyI', shift: true, hint: 'Shift+I' },
  'উ': { code: 'KeyU', shift: false, hint: 'u' },
  'ু': { code: 'KeyU', shift: false, hint: 'u' },
  'ঊ': { code: 'KeyU', shift: true, hint: 'Shift+U' },
  'ূ': { code: 'KeyU', shift: true, hint: 'Shift+U' },
  'এ': { code: 'KeyE', shift: false, hint: 'e' },
  'ে': { code: 'KeyE', shift: false, hint: 'e' },
  'ঐ': { code: 'KeyO', shift: false, hint: 'oi' },
  'ৈ': { code: 'KeyO', shift: false, hint: 'oi' },
  'ও': { code: 'KeyO', shift: false, hint: 'o' },
  'ো': { code: 'KeyO', shift: false, hint: 'o' },
  'ঔ': { code: 'KeyO', shift: false, hint: 'ou' },
  'ৌ': { code: 'KeyO', shift: false, hint: 'ou' },
  'ক': { code: 'KeyK', shift: false, hint: 'k' },
  'খ': { code: 'KeyK', shift: false, hint: 'kh' },
  'গ': { code: 'KeyG', shift: false, hint: 'g' },
  'ঘ': { code: 'KeyG', shift: false, hint: 'gh' },
  'ঙ': { code: 'KeyN', shift: false, hint: 'ng' },
  'চ': { code: 'KeyC', shift: false, hint: 'c / ch' },
  'ছ': { code: 'KeyC', shift: false, hint: 'chh' },
  'জ': { code: 'KeyJ', shift: false, hint: 'j' },
  'ঝ': { code: 'KeyJ', shift: false, hint: 'jh' },
  'ট': { code: 'KeyT', shift: false, hint: 't' },
  'ঠ': { code: 'KeyT', shift: false, hint: 'th' },
  'ড': { code: 'KeyD', shift: false, hint: 'd' },
  'ঢ': { code: 'KeyD', shift: false, hint: 'dh' },
  'ণ': { code: 'KeyN', shift: true, hint: 'Shift+N' },
  'ত': { code: 'KeyT', shift: true, hint: 'Shift+T' },
  'থ': { code: 'KeyT', shift: true, hint: 'Th' },
  'দ': { code: 'KeyD', shift: true, hint: 'Shift+D' },
  'ধ': { code: 'KeyD', shift: true, hint: 'Dh' },
  'ন': { code: 'KeyN', shift: false, hint: 'n' },
  'প': { code: 'KeyP', shift: false, hint: 'p' },
  'ফ': { code: 'KeyF', shift: false, hint: 'f / ph' },
  'ব': { code: 'KeyB', shift: false, hint: 'b' },
  'ভ': { code: 'KeyV', shift: false, hint: 'v / bh' },
  'ম': { code: 'KeyM', shift: false, hint: 'm' },
  'য': { code: 'KeyZ', shift: false, hint: 'z' },
  'র': { code: 'KeyR', shift: false, hint: 'r' },
  'ল': { code: 'KeyL', shift: false, hint: 'l' },
  'শ': { code: 'KeyS', shift: true, hint: 'S / sh' },
  'ষ': { code: 'KeyS', shift: true, hint: 'Sh' },
  'স': { code: 'KeyS', shift: false, hint: 's' },
  'হ': { code: 'KeyH', shift: false, hint: 'h' },
  'ড়': { code: 'KeyR', shift: true, hint: 'Shift+R' },
  'ঢ়': { code: 'KeyR', shift: true, hint: 'Rh' },
  'য়': { code: 'KeyY', shift: false, hint: 'y' },
  'ং': { code: 'KeyN', shift: false, hint: 'ng' },
  'ঃ': { code: 'KeyH', shift: true, hint: 'Shift+H' },
  'ঁ': { code: 'Digit7', shift: true, hint: '^' },
  '্': { code: 'Equal', shift: true, hint: '+' },
  '।': { code: 'Period', shift: false, hint: '.' },
};

export function getNextKeyHint(
  expectedGrapheme: string,
  layoutId: LayoutId,
  customOverrides?: CustomLayoutOverrides,
  currentlyTypedPrefix = ''
): KeyHint | null {
  if (!expectedGrapheme) return null;

  if (expectedGrapheme === ' ') {
    const spaceSpec = KEY_BY_CODE['Space'];
    return {
      code: 'Space',
      shiftRequired: false,
      fingerId: spaceSpec.finger,
      keySpec: spaceSpec,
      displayLabel: 'Space',
    };
  }

  if (expectedGrapheme === '\n') {
    const enterSpec = KEY_BY_CODE['Enter'];
    return {
      code: 'Enter',
      shiftRequired: false,
      fingerId: enterSpec.finger,
      keySpec: enterSpec,
      displayLabel: 'Enter',
    };
  }

  // If currently composing a multi-codepoint cluster, aim at the remaining next codepoint
  const remainingTarget =
    currentlyTypedPrefix && expectedGrapheme.startsWith(currentlyTypedPrefix)
      ? expectedGrapheme.slice(currentlyTypedPrefix.length)
      : expectedGrapheme;

  const targetChar = Array.from(remainingTarget)[0] ?? Array.from(expectedGrapheme)[0];

  if (layoutId === 'bn-phonetic') {
    const phonetic = PHONETIC_REVERSE_HINTS[targetChar];
    if (phonetic && KEY_BY_CODE[phonetic.code]) {
      const spec = KEY_BY_CODE[phonetic.code];
      return {
        code: spec.code,
        shiftRequired: phonetic.shift,
        fingerId: spec.finger,
        keySpec: spec,
        displayLabel: targetChar,
        phoneticHint: phonetic.hint,
      };
    }
  }

  const map = getEffectiveLayoutMap(layoutId, customOverrides);

  // Check exact multi-char match first (e.g. Arabic 'لا', Urdu 'بھ')
  for (const [code, mapping] of Object.entries(map)) {
    const spec = KEY_BY_CODE[code];
    if (!spec) continue;
    if (mapping.normal === remainingTarget || mapping.normal === targetChar) {
      return {
        code,
        shiftRequired: false,
        fingerId: spec.finger,
        keySpec: spec,
        displayLabel: mapping.normal,
      };
    }
    if (mapping.shift === remainingTarget || mapping.shift === targetChar) {
      return {
        code,
        shiftRequired: true,
        fingerId: spec.finger,
        keySpec: spec,
        displayLabel: mapping.shift,
      };
    }
  }

  // Fallback to Space / first char QWERTY
  return null;
}
