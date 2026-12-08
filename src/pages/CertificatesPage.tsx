import React, { useMemo, useState } from 'react';
import { Award, Download } from 'lucide-react';
import { LANGUAGES } from '../keyboard-layouts/languages';
import {
  Certificate,
  DashboardSummary,
  DifficultyLevel,
  LanguageId,
  UserProfile,
} from '../shared/types';
import { exportCertificatePdf } from '../utils/exportUtils';

interface CertificatesPageProps {
  user: UserProfile;
  summary: DashboardSummary;
  certificates: Certificate[];
  onIssueCertificate: (input: {
    userId: string;
    studentName: string;
    languageId: LanguageId;
    courseLevel: DifficultyLevel;
    wpm: number;
    accuracy: number;
  }) => Promise<Certificate>;
}

export const CertificatesPage: React.FC<CertificatesPageProps> = ({
  user,
  summary,
  certificates,
  onIssueCertificate,
}) => {
  const [studentName, setStudentName] = useState(user.username);
  const [languageId, setLanguageId] = useState<LanguageId>(user.preferredLanguage);
  const [courseLevel, setCourseLevel] = useState<DifficultyLevel>(user.currentLevel);
  const [issuing, setIssuing] = useState(false);

  const previewCert: Certificate = useMemo(() => {
    if (certificates.length > 0) return certificates[0];
    return {
      id: 'preview',
      certificateNumber: 'TMP-PREVIEW',
      userId: user.id,
      studentName: studentName || user.username,
      languageId,
      courseLevel,
      wpm: summary.bestWpm || summary.averageWpm,
      accuracy: summary.averageAccuracy,
      issuedAt: new Date().toISOString(),
    };
  }, [certificates, user, studentName, languageId, courseLevel, summary]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) return;
    setIssuing(true);
    try {
      const created = await onIssueCertificate({
        userId: user.id,
        studentName: studentName.trim(),
        languageId,
        courseLevel,
        wpm: summary.bestWpm || summary.averageWpm,
        accuracy: summary.averageAccuracy,
      });
      exportCertificatePdf(created);
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Certificate Generator Form */}
        <form
          onSubmit={handleIssue}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Generate Milestone Certificate
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Uses your recorded local speed ({summary.bestWpm} best WPM) and accuracy ({summary.averageAccuracy}%).
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="cert-student-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Student Name
              </label>
              <input
                id="cert-student-name"
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="cert-language"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Language Track
              </label>
              <select
                id="cert-language"
                value={languageId}
                onChange={(e) => setLanguageId(e.target.value as LanguageId)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {Object.values(LANGUAGES).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cert-level"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Course Level
              </label>
              <select
                id="cert-level"
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value as DifficultyLevel)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm capitalize"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={issuing}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
          >
            <Award className="w-4 h-4" />
            {issuing ? 'Generating...' : 'Generate & Export PDF Certificate'}
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Certificates reflect personal offline practice milestones inside Typing Master Pro and are not formally accredited credentials.
          </p>
        </form>

        {/* Live Certificate Visual Preview */}
        <div className="lg:col-span-7 rounded-xl border-2 border-slate-800 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between text-center">
          <div className="border border-sky-600/40 rounded-lg p-6 space-y-3">
            <div className="text-[11px] font-semibold tracking-widest text-sky-600 dark:text-sky-400">
              TYPING MASTER PRO — OFFLINE MILESTONE RECORD
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Certificate of Completion
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Presented locally to
            </p>
            <div className="text-2xl font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2 max-w-sm mx-auto">
              {studentName || user.username}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              for completing self-paced touch-typing practice in{' '}
              <strong>{LANGUAGES[languageId].name}</strong> ({courseLevel} level)
            </p>
            <div className="pt-2 flex items-center justify-center gap-6 font-mono tabular-nums text-sm">
              <span>
                Speed: <strong>{summary.bestWpm || summary.averageWpm} WPM</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Accuracy: <strong>{summary.averageAccuracy}%</strong>
              </span>
            </div>
            <div className="pt-4 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span>Date: {new Date(previewCert.issuedAt).toLocaleDateString()}</span>
              <span>ID: {previewCert.certificateNumber}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Issued Certificates Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Saved Certificates ({certificates.length})
        </h3>
        {certificates.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No certificates generated yet. Use the form above to generate and save a local PDF certificate.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {cert.studentName} · {LANGUAGES[cert.languageId].name} ({cert.courseLevel})
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {cert.certificateNumber} · {cert.wpm} WPM · {cert.accuracy}% ·{' '}
                    {new Date(cert.issuedAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => exportCertificatePdf(cert)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
