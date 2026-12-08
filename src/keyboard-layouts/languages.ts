import { KeyboardLayoutMeta, LanguageId, LanguageMeta, LayoutId } from '../shared/types';

export const LANGUAGES: Record<LanguageId, LanguageMeta> = {
  en: {
    id: 'en',
    name: 'English',
    nativeName: 'English',
    direction: 'ltr',
    defaultLayoutId: 'en-qwerty',
    fontClass: 'font-lang-en',
  },
  bn: {
    id: 'bn',
    name: 'Bangla',
    nativeName: 'বাংলা',
    direction: 'ltr',
    defaultLayoutId: 'bn-phonetic',
    fontClass: 'font-lang-bn',
  },
  ar: {
    id: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    direction: 'rtl',
    defaultLayoutId: 'ar-101',
    fontClass: 'font-lang-ar',
  },
  ur: {
    id: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    direction: 'rtl',
    defaultLayoutId: 'ur-phonetic',
    fontClass: 'font-lang-ur',
  },
};

export const KEYBOARD_LAYOUTS: Record<LayoutId, KeyboardLayoutMeta> = {
  'en-qwerty': {
    id: 'en-qwerty',
    languageId: 'en',
    name: 'English QWERTY',
    description: 'Standard US QWERTY touch-typing layout with 10-finger home row positioning.',
    isPhonetic: false,
  },
  'bn-phonetic': {
    id: 'bn-phonetic',
    languageId: 'bn',
    name: 'Bangla Phonetic',
    description:
      'Romanized phonetic Bangla engine supporting vowels, consonants, কার, ফলা, রেফ, and যুক্তাক্ষর.',
    isPhonetic: true,
  },
  'bn-bijoy-style': {
    id: 'bn-bijoy-style',
    languageId: 'bn',
    name: 'Bangla Fixed (Bijoy-Style Configurable)',
    description:
      'Configurable fixed-key Bangla layout inspired by classic desktop fixed-key typing with g-link conjuncts.',
    isPhonetic: false,
    isOfficialDisclaimer:
      'Configurable Bijoy-style fixed layout for offline training. Individual keys can be customized in Layout Customizer.',
  },
  'ar-101': {
    id: 'ar-101',
    languageId: 'ar',
    name: 'Arabic 101 Standard',
    description: 'Standard Windows Arabic (101) keyboard layout with full right-to-left rendering.',
    isPhonetic: false,
  },
  'ur-phonetic': {
    id: 'ur-phonetic',
    languageId: 'ur',
    name: 'Urdu Phonetic',
    description: 'Phonetic Urdu keyboard mapping with full right-to-left Nastaliq/Naskh rendering.',
    isPhonetic: true,
  },
};

export function getLayoutsForLanguage(languageId: LanguageId): KeyboardLayoutMeta[] {
  return Object.values(KEYBOARD_LAYOUTS).filter((l) => l.languageId === languageId);
}
