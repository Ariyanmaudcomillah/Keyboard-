import test from 'node:test';
import assert from 'node:assert/strict';
import { processPhysicalKeyInput, transliterateBanglaPhonetic } from './inputMethod';
import { getNextKeyHint } from './layouts';

test('Bangla phonetic composer converts vowels, consonants, kar, and conjuncts', () => {
  assert.equal(transliterateBanglaPhonetic('amar'), 'আমার');
  assert.equal(transliterateBanglaPhonetic('bangla'), 'বাংলা');
  assert.equal(transliterateBanglaPhonetic('k+Sho'), 'ক্ষো');
});

test('Bangla Bijoy-style fixed engine maps physical keys separately from phonetic', () => {
  // KeyJ -> ক, KeyF -> া, KeyM -> ম => কাম
  let text = '';
  for (const code of ['KeyJ', 'KeyF', 'KeyM']) {
    const res = processPhysicalKeyInput({
      layoutId: 'bn-bijoy-style',
      code,
      key: 'a',
      shiftKey: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      currentText: text,
      phoneticBuffer: '',
    });
    text = res.nextText;
  }
  assert.equal(text, 'কাম');
});

test('Arabic 101 and Urdu Phonetic map keys accurately', () => {
  const ar = processPhysicalKeyInput({
    layoutId: 'ar-101',
    code: 'KeyA',
    key: 'a',
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    currentText: '',
    phoneticBuffer: '',
  });
  assert.equal(ar.nextText, 'ش');

  const ur = processPhysicalKeyInput({
    layoutId: 'ur-phonetic',
    code: 'KeyA',
    key: 'a',
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    currentText: '',
    phoneticBuffer: '',
  });
  assert.equal(ur.nextText, 'ا');
});

test('Custom layout overrides apply to Bijoy-style without altering base defaults', () => {
  const custom = {
    'bn-bijoy-style': {
      KeyJ: { normal: 'খ', shift: 'ক' },
    },
  };
  const res = processPhysicalKeyInput({
    layoutId: 'bn-bijoy-style',
    code: 'KeyJ',
    key: 'j',
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    currentText: '',
    phoneticBuffer: '',
    customOverrides: custom,
  });
  assert.equal(res.nextText, 'খ');
});

test('getNextKeyHint resolves target finger and shift requirement', () => {
  const hintEn = getNextKeyHint('A', 'en-qwerty');
  assert.equal(hintEn?.code, 'KeyA');
  assert.equal(hintEn?.shiftRequired, true);
  assert.equal(hintEn?.fingerId, 'L_PINKY');

  const hintAr = getNextKeyHint('ش', 'ar-101');
  assert.equal(hintAr?.code, 'KeyA');
  assert.equal(hintAr?.fingerId, 'L_PINKY');
});
