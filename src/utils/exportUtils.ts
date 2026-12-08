import { jsPDF } from 'jspdf';
import { LANGUAGES } from '../keyboard-layouts/languages';
import {
  Certificate,
  GameScore,
  LessonProgress,
  PracticeSession,
  TypingTestResult,
  UserProfile,
} from '../shared/types';

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function triggerFileDownload(
  content: BlobPart,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function exportProgressCsv(params: {
  user: UserProfile;
  sessions: PracticeSession[];
  tests: TypingTestResult[];
}): void {
  const headers = [
    'RecordType',
    'Date',
    'Language',
    'Layout',
    'DurationSec',
    'WPM',
    'AccuracyPct',
    'WordsOrCorrect',
  ];

  const rows: string[][] = [];
  for (const s of params.sessions) {
    rows.push([
      `Session (${s.sessionType})`,
      s.createdAt,
      LANGUAGES[s.languageId]?.name ?? s.languageId,
      s.layoutId,
      String(s.durationSec),
      String(s.wpm),
      String(s.accuracy),
      String(s.wordsTyped),
    ]);
  }
  for (const t of params.tests) {
    rows.push([
      'Speed Test',
      t.createdAt,
      LANGUAGES[t.languageId]?.name ?? t.languageId,
      t.layoutId,
      String(t.durationSec),
      String(t.netWpm),
      String(t.accuracy),
      String(t.totalWords),
    ]);
  }

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');

  const safeName = params.user.username.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerFileDownload(
    csvContent,
    `typing-master-pro-progress-${safeName}-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8'
  );
}

export function exportProgressPdf(params: {
  user: UserProfile;
  sessions: PracticeSession[];
  tests: TypingTestResult[];
  lessonProgress: LessonProgress[];
  gameScores: GameScore[];
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const completedLessons = params.lessonProgress.filter((p) => p.completed).length;
  const totalMinutes = Math.round(
    params.sessions.reduce((sum, s) => sum + s.durationSec, 0) / 60
  );
  const avgWpm =
    params.sessions.length > 0
      ? Math.round(
          params.sessions.reduce((sum, s) => sum + s.wpm, 0) / params.sessions.length
        )
      : 0;
  const avgAcc =
    params.sessions.length > 0
      ? Math.round(
          (params.sessions.reduce((sum, s) => sum + s.accuracy, 0) /
            params.sessions.length) *
            10
        ) / 10
      : 0;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Typing Master Pro — Progress Report', 16, 15);
  doc.setFontSize(10);
  doc.text(
    `Profile: ${params.user.username}   |   Generated: ${new Date().toLocaleDateString()}`,
    16,
    24
  );

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('Performance Summary', 16, 44);
  doc.setFontSize(10);
  doc.text(`Completed Lessons: ${completedLessons}`, 16, 52);
  doc.text(`Total Practice Time: ${totalMinutes} minutes`, 16, 58);
  doc.text(`Average Speed: ${avgWpm} WPM`, 110, 52);
  doc.text(`Average Accuracy: ${avgAcc}%`, 110, 58);
  doc.text(`Completed Speed Tests: ${params.tests.length}`, 16, 64);
  doc.text(`Recorded Game Rounds: ${params.gameScores.length}`, 110, 64);

  doc.setDrawColor(226, 232, 240);
  doc.line(16, 70, 194, 70);

  doc.setFontSize(12);
  doc.text('Recent Speed Tests', 16, 79);
  doc.setFontSize(9);
  let y = 87;
  if (params.tests.length === 0) {
    doc.text('No typing tests recorded yet.', 16, y);
    y += 8;
  } else {
    for (const t of params.tests.slice(0, 14)) {
      const lang = LANGUAGES[t.languageId]?.name ?? t.languageId;
      doc.text(
        `${t.createdAt.slice(0, 10)}  |  ${lang} (${t.layoutId})  |  Net: ${t.netWpm} WPM  |  Gross: ${t.grossWpm} WPM  |  Accuracy: ${t.accuracy}%`,
        16,
        y
      );
      y += 6.5;
    }
  }

  y += 6;
  doc.setFontSize(12);
  doc.text('Recent Practice Sessions', 16, y);
  y += 8;
  doc.setFontSize(9);
  if (params.sessions.length === 0) {
    doc.text('No practice sessions recorded yet.', 16, y);
  } else {
    for (const s of params.sessions.slice(0, 14)) {
      const lang = LANGUAGES[s.languageId]?.name ?? s.languageId;
      doc.text(
        `${s.createdAt.slice(0, 10)}  |  ${s.sessionType.toUpperCase()}  |  ${lang}  |  ${s.wpm} WPM  |  ${s.accuracy}%  |  ${s.durationSec}s`,
        16,
        y
      );
      y += 6.5;
      if (y > 275) break;
    }
  }

  const safeName = params.user.username.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`typing-master-pro-report-${safeName}.pdf`);
}

export function exportCertificatePdf(cert: Certificate): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Outer refined border
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 297, 210, 'F');
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1.4);
  doc.rect(12, 12, 273, 186);
  doc.setDrawColor(2, 132, 199);
  doc.setLineWidth(0.5);
  doc.rect(16, 16, 265, 178);

  doc.setTextColor(2, 132, 199);
  doc.setFontSize(11);
  doc.text('TYPING MASTER PRO — MULTILINGUAL OFFLINE TUTOR', 148.5, 36, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(28);
  doc.text('Certificate of Milestone Achievement', 148.5, 56, { align: 'center' });

  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('This certificate acknowledges that', 148.5, 76, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(26);
  doc.text(cert.studentName, 148.5, 95, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.line(80, 101, 217, 101);

  const langName = LANGUAGES[cert.languageId]?.name ?? cert.languageId;
  const levelLabel = cert.courseLevel.charAt(0).toUpperCase() + cert.courseLevel.slice(1);

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(13);
  doc.text(
    `has completed self-paced touch-typing practice in ${langName} (${levelLabel} Level)`,
    148.5,
    115,
    { align: 'center' }
  );

  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Recorded Speed: ${cert.wpm} Net WPM     |     Accuracy: ${cert.accuracy}%`,
    148.5,
    132,
    { align: 'center' }
  );

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Issued Date: ${new Date(cert.issuedAt).toLocaleDateString()}`, 45, 165);
  doc.text(`Certificate ID: ${cert.certificateNumber}`, 252, 165, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note: Generated locally offline for personal milestone tracking. Not an officially accredited academic credential.',
    148.5,
    183,
    { align: 'center' }
  );

  doc.save(`${cert.certificateNumber}.pdf`);
}
