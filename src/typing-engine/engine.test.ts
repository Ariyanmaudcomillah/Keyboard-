import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTypedText,
  createTypingEngine,
  getTypingSnapshot,
  pauseTypingEngine,
  resumeTypingEngine,
} from './engine';
import { calculateAccuracy, calculateNetWpm } from './metrics';
import { splitGraphemes } from './unicode';

test('splitGraphemes preserves Bangla conjuncts and vowel signs', () => {
  const clusters = splitGraphemes('বাংলা শিক্ষা', 'bn');
  assert.equal(clusters.includes('বাং') || clusters.includes('বা'), true);
  assert.equal(clusters.includes('ক্ষা'), true);
});

test('splitGraphemes preserves Arabic and Urdu characters without corruption', () => {
  const ar = splitGraphemes('السلام عليكم', 'ar');
  assert.equal(ar.length > 0, true);
  assert.equal(ar.join(''), 'السلام عليكم');

  const ur = splitGraphemes('پاکستان زندہ باد', 'ur');
  assert.equal(ur.join(''), 'پاکستان زندہ باد');
});

test('WPM and accuracy calculations follow standard formulas', () => {
  // 250 correct chars = 50 words in 1 minute (60000 ms) => 50 WPM
  assert.equal(calculateNetWpm(250, 60000), 50);
  // 9 correct out of 10 attempted => 90%
  assert.equal(calculateAccuracy(9, 10), 90);
});

test('typing engine tracks progress, backspace, pause/resume, and completion', () => {
  let engine = createTypingEngine('abc', 'en');
  engine = applyTypedText(engine, 'a', 1000);
  engine = applyTypedText(engine, 'ax', 2000); // 1 error
  engine = applyTypedText(engine, 'a', 2500); // backspace
  engine = pauseTypingEngine(engine, 3000);
  engine = resumeTypingEngine(engine, 8000); // 5s paused excluded
  engine = applyTypedText(engine, 'abc', 11000);

  const snap = getTypingSnapshot(engine, 11000);
  assert.equal(snap.isCompleted, true);
  assert.equal(snap.elapsedMs, 5000); // 11000 - 1000 - 5000 paused
  assert.equal(snap.correctChars, 3);
  assert.equal(snap.progressPercent, 100);
});

test('typing engine handles Bangla multi-codepoint grapheme composing smoothly', () => {
  let engine = createTypingEngine('কাম', 'bn');
  engine = applyTypedText(engine, 'ক', 1000);
  const midSnap = getTypingSnapshot(engine, 1500);
  assert.equal(midSnap.evaluated[0].status, 'composing');
  assert.equal(midSnap.evaluated[0].target, 'কা');

  engine = applyTypedText(engine, 'কাম', 2000);
  const doneSnap = getTypingSnapshot(engine, 2000);
  assert.equal(doneSnap.isCompleted, true);
  assert.equal(doneSnap.evaluated[0].status, 'correct');
  assert.equal(doneSnap.evaluated[1].status, 'correct');
});

test('strict blockOnError mode keeps cursor on expected character and sets red warning until corrected', () => {
  let engine = createTypingEngine('jf', 'en');
  engine = applyTypedText(engine, 'k', 1000, { blockOnError: true });

  // Wrong character does NOT enter typedText or advance cursor
  assert.equal(engine.typedText, '');
  assert.equal(engine.errorCount, 1);
  assert.equal(engine.hasActiveError, true);
  assert.equal(engine.lastWrongChar, 'k');

  const errSnap = getTypingSnapshot(engine, 1200);
  assert.equal(errSnap.nextExpectedGrapheme, 'j');
  assert.equal(errSnap.hasActiveError, true);

  // Pressing the correct key 'j' clears the red warning and advances
  engine = applyTypedText(engine, 'j', 1500, { blockOnError: true });
  assert.equal(engine.typedText, 'j');
  assert.equal(engine.hasActiveError, false);
  assert.equal(getTypingSnapshot(engine, 1600).nextExpectedGrapheme, 'f');
});
