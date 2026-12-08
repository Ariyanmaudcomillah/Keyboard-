/**
 * Standard touch-typing WPM and accuracy calculations.
 */

export function calculateGrossWpm(totalAttemptedChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || totalAttemptedChars <= 0) return 0;
  const minutes = Math.max(elapsedMs / 60000, 1 / 60); // floor 1s to avoid initial spike
  return Math.round((totalAttemptedChars / 5) / minutes);
}

export function calculateNetWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || correctChars <= 0) return 0;
  const minutes = Math.max(elapsedMs / 60000, 1 / 60);
  // Standard formula: WPM = (Total correctly typed characters / 5) / Time in minutes
  return Math.round((correctChars / 5) / minutes);
}

export function calculateAccuracy(correctChars: number, totalAttemptedChars: number): number {
  if (totalAttemptedChars <= 0) return 100;
  const pct = (correctChars / totalAttemptedChars) * 100;
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
