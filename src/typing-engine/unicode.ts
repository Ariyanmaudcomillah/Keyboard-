/**
 * Unicode-aware grapheme segmentation utilities.
 * Ensures Bangla conjuncts (যুক্তাক্ষর), vowel signs (কার), Arabic tashkeel,
 * and Urdu combining marks are never split mid-cluster in UI rendering.
 */

const COMBINING_RE = /[\u0300-\u036F\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7\u09E2-\u09E3\u200C\u200D]/;
const VIRAMA = '\u09CD'; // Bangla Hasant

export function splitGraphemes(text: string, locale = 'en'): string[] {
  if (!text) return [];
  const normalized = text.normalize('NFC');

  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(locale, { granularity: 'grapheme' });
    const segments: string[] = [];
    for (const part of segmenter.segment(normalized)) {
      segments.push(part.segment);
    }
    return segments;
  }

  // Fallback clusterer preserving virama-linked conjuncts and combining marks
  const chars = Array.from(normalized);
  const clusters: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (clusters.length > 0) {
      const prev = clusters[clusters.length - 1];
      if (COMBINING_RE.test(ch) || prev.endsWith(VIRAMA)) {
        clusters[clusters.length - 1] = prev + ch;
        continue;
      }
    }
    clusters.push(ch);
  }
  return clusters;
}

export function countCodePoints(text: string): number {
  return Array.from(text.normalize('NFC')).length;
}

export function isGraphemePrefix(typedCluster: string, targetCluster: string): boolean {
  if (!typedCluster) return true;
  const typed = typedCluster.normalize('NFC');
  const target = targetCluster.normalize('NFC');
  return target.startsWith(typed) && typed.length < target.length;
}
