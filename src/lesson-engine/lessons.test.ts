import test from 'node:test';
import assert from 'node:assert/strict';
import { getLessonsByLanguage, LESSONS } from './lessons';
import { LanguageId } from '../shared/types';

test('LESSONS contains expanded curriculum with unique IDs and sequential order per language', () => {
  const ids = new Set<string>();
  for (const l of LESSONS) {
    assert.ok(!ids.has(l.id), `Duplicate lesson ID: ${l.id}`);
    ids.add(l.id);
    assert.ok(l.targetText.trim().length > 0, `Empty targetText in ${l.id}`);
  }

  const counts: Record<LanguageId, number> = {
    en: 16,
    bn: 16,
    ar: 12,
    ur: 12,
  };

  for (const [lang, expectedCount] of Object.entries(counts) as Array<[LanguageId, number]>) {
    const list = getLessonsByLanguage(lang);
    assert.equal(list.length, expectedCount);
    list.forEach((l, idx) => {
      assert.equal(l.orderIndex, idx + 1);
    });
  }
});
