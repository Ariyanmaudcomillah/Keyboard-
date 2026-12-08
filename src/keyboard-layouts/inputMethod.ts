import { CustomLayoutOverrides, LayoutId } from '../shared/types';
import { getEffectiveLayoutMap } from './layouts';

/**
 * Input Method Engines:
 * - English Direct QWERTY
 * - Bangla Phonetic (Romanized stateful composer, separate from Bijoy-style)
 * - Bangla Fixed (Bijoy-style configurable direct key engine)
 * - Arabic 101 Direct
 * - Urdu Phonetic Direct
 */

export interface InputMethodProcessResult {
  nextText: string;
  nextPhoneticBuffer: string;
  handled: boolean;
}

const CONSONANTS_PHONETIC: Array<[string, string]> = [
  ['chh', 'ছ'],
  ['kh', 'খ'],
  ['gh', 'ঘ'],
  ['ng', 'ং'],
  ['ch', 'চ'],
  ['jh', 'ঝ'],
  ['Th', 'থ'],
  ['th', 'ঠ'],
  ['Dh', 'ধ'],
  ['dh', 'ঢ'],
  ['ph', 'ফ'],
  ['bh', 'ভ'],
  ['sh', 'শ'],
  ['Sh', 'ষ'],
  ['Rh', 'ঢ়'],
  ['Ng', 'ঙ'],
  ['NG', 'ঞ'],
  ['k', 'ক'],
  ['g', 'গ'],
  ['c', 'চ'],
  ['j', 'জ'],
  ['T', 'ত'],
  ['t', 'ট'],
  ['D', 'দ'],
  ['d', 'ড'],
  ['N', 'ণ'],
  ['n', 'ন'],
  ['p', 'প'],
  ['f', 'ফ'],
  ['b', 'ব'],
  ['v', 'ভ'],
  ['m', 'ম'],
  ['z', 'য'],
  ['r', 'র'],
  ['l', 'ল'],
  ['S', 'শ'],
  ['s', 'স'],
  ['h', 'হ'],
  ['R', 'ড়'],
  ['y', 'য়'],
  ['Y', 'য'],
];

const VOWELS_STANDALONE: Array<[string, string]> = [
  ['oi', 'ঐ'],
  ['ou', 'ঔ'],
  ['O', 'অ'],
  ['a', 'আ'],
  ['i', 'ই'],
  ['I', 'ঈ'],
  ['u', 'উ'],
  ['U', 'ঊ'],
  ['e', 'এ'],
  ['o', 'ও'],
  ['A', 'আ'],
];

const VOWELS_KAR: Array<[string, string]> = [
  ['oi', 'ৈ'],
  ['ou', 'ৌ'],
  ['a', 'া'],
  ['i', 'ি'],
  ['I', 'ী'],
  ['u', 'ু'],
  ['U', 'ূ'],
  ['e', 'ে'],
  ['o', 'ো'],
  ['O', ''], // inherent vowel 'অ' drops kar
];

const DIGITS_BN: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

const BANGLA_CONSONANT_RE = /[\u0995-\u09B9\u09DC-\u09DF]$/;

function convertPhoneticChunk(roman: string): string {
  if (!roman) return '';
  let out = '';
  let i = 0;

  while (i < roman.length) {
    const rest = roman.slice(i);

    // Special symbols & conjuncts
    if (rest.startsWith('.')) {
      out += '।';
      i += 1;
      continue;
    }
    if (rest.startsWith('..')) {
      out += '.';
      i += 2;
      continue;
    }
    if (rest.startsWith('`')) {
      out += '্';
      i += 1;
      continue;
    }
    if (rest.startsWith('^^') || rest.startsWith('^')) {
      out += 'ঁ';
      i += 1;
      continue;
    }
    if (rest.startsWith('+')) {
      out += '্';
      i += 1;
      continue;
    }
    if (rest.startsWith('rri')) {
      if (BANGLA_CONSONANT_RE.test(out)) {
        out += 'ৃ';
      } else {
        out += 'ঋ';
      }
      i += 3;
      continue;
    }
    if (rest.startsWith('Z')) {
      // Ja-fala
      out += '্য';
      i += 1;
      continue;
    }

    // Digits
    if (DIGITS_BN[rest[0]]) {
      out += DIGITS_BN[rest[0]];
      i += 1;
      continue;
    }

    // Check consonant match
    const cMatch = CONSONANTS_PHONETIC.find(([key]) => rest.startsWith(key));
    if (cMatch) {
      out += cMatch[1];
      i += cMatch[0].length;
      continue;
    }

    // Check vowel match (dependent kar if preceded by Bangla consonant)
    if (BANGLA_CONSONANT_RE.test(out)) {
      const kMatch = VOWELS_KAR.find(([key]) => rest.startsWith(key));
      if (kMatch) {
        out += kMatch[1];
        i += kMatch[0].length;
        continue;
      }
    }

    const vMatch = VOWELS_STANDALONE.find(([key]) => rest.startsWith(key));
    if (vMatch) {
      out += vMatch[1];
      i += vMatch[0].length;
      continue;
    }

    out += rest[0];
    i += 1;
  }

  return out;
}

/**
 * Translates an active Roman phonetic word buffer into Bangla while keeping
 * multi-character phonetic sequences (like `kh`, `oi`, `k+S`) composable.
 */
export function transliterateBanglaPhonetic(romanWord: string): string {
  return convertPhoneticChunk(romanWord);
}

export function processPhysicalKeyInput(params: {
  layoutId: LayoutId;
  code: string;
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  currentText: string;
  phoneticBuffer: string;
  customOverrides?: CustomLayoutOverrides;
}): InputMethodProcessResult {
  const {
    layoutId,
    code,
    key,
    shiftKey,
    ctrlKey,
    altKey,
    metaKey,
    currentText,
    phoneticBuffer,
    customOverrides,
  } = params;

  if (ctrlKey || altKey || metaKey) {
    return { nextText: currentText, nextPhoneticBuffer: phoneticBuffer, handled: false };
  }

  if (key === 'Backspace') {
    if (layoutId === 'bn-phonetic' && phoneticBuffer.length > 0) {
      const prevConverted = transliterateBanglaPhonetic(phoneticBuffer);
      const nextBuffer = phoneticBuffer.slice(0, -1);
      const nextConverted = transliterateBanglaPhonetic(nextBuffer);
      const baseText = prevConverted.length > 0 && currentText.endsWith(prevConverted)
        ? currentText.slice(0, currentText.length - prevConverted.length)
        : Array.from(currentText).slice(0, -1).join('');
      return {
        nextText: baseText + nextConverted,
        nextPhoneticBuffer: nextBuffer,
        handled: true,
      };
    }
    const chars = Array.from(currentText);
    chars.pop();
    return {
      nextText: chars.join(''),
      nextPhoneticBuffer: '',
      handled: true,
    };
  }

  if (key === ' ' || code === 'Space') {
    return {
      nextText: currentText + ' ',
      nextPhoneticBuffer: '',
      handled: true,
    };
  }

  if (key === 'Enter' || code === 'Enter') {
    return {
      nextText: currentText + '\n',
      nextPhoneticBuffer: '',
      handled: true,
    };
  }

  // Only printable single characters
  if (key.length !== 1) {
    return { nextText: currentText, nextPhoneticBuffer: phoneticBuffer, handled: false };
  }

  // 1. English QWERTY direct
  if (layoutId === 'en-qwerty') {
    return {
      nextText: currentText + key,
      nextPhoneticBuffer: '',
      handled: true,
    };
  }

  // 2. Bangla Phonetic stateful engine
  if (layoutId === 'bn-phonetic') {
    // Allow non-ASCII direct Bangla input if OS IME is already active
    if (/[\u0980-\u09FF]/.test(key)) {
      return {
        nextText: currentText + key,
        nextPhoneticBuffer: '',
        handled: true,
      };
    }

    if (/^[a-zA-Z0-9.+^`]$/.test(key)) {
      const prevConverted = transliterateBanglaPhonetic(phoneticBuffer);
      const nextBuffer = phoneticBuffer + key;
      const nextConverted = transliterateBanglaPhonetic(nextBuffer);
      const baseText =
        prevConverted.length > 0 && currentText.endsWith(prevConverted)
          ? currentText.slice(0, currentText.length - prevConverted.length)
          : currentText;

      return {
        nextText: baseText + nextConverted,
        nextPhoneticBuffer: nextBuffer,
        handled: true,
      };
    }

    return {
      nextText: currentText + key,
      nextPhoneticBuffer: '',
      handled: true,
    };
  }

  // 3. Fixed-key layouts: Bangla Bijoy-style, Arabic 101, Urdu Phonetic
  const layoutMap = getEffectiveLayoutMap(layoutId, customOverrides);
  const mapping = layoutMap[code];
  if (mapping) {
    const mappedChar = shiftKey ? mapping.shift : mapping.normal;
    return {
      nextText: currentText + mappedChar,
      nextPhoneticBuffer: '',
      handled: true,
    };
  }

  return {
    nextText: currentText + key,
    nextPhoneticBuffer: '',
    handled: true,
  };
}
