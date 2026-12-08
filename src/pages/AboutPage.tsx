import React from 'react';
import { storageBridge } from '../shared/storageBridge';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-5 max-w-4xl">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Typing Master Pro — Multilingual Offline Tutor
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Offline desktop and web touch-typing application built with TypeScript, React, Electron, SQLite, Three.js, and locally bundled Noto &amp; JetBrains Mono fonts for English, Bangla (Phonetic &amp; Bijoy-Style Configurable), Arabic (RTL), and Urdu (RTL).
        </p>
        <div className="pt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
          Runtime Storage Mode:{' '}
          {storageBridge.isElectronDesktop
            ? 'Electron Desktop Main Process (Native File SQLite)'
            : 'Offline Browser SQLite WASM + IndexedDB'}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Keyboard Shortcuts
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-300">
          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-1.5">
            <span>Dashboard</span>
            <kbd className="font-mono font-semibold">Alt + 1</kbd>
          </div>
          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-1.5">
            <span>Typing Lessons</span>
            <kbd className="font-mono font-semibold">Alt + 2</kbd>
          </div>
          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-1.5">
            <span>Free Practice</span>
            <kbd className="font-mono font-semibold">Alt + 3</kbd>
          </div>
          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-1.5">
            <span>Typing Speed Test</span>
            <kbd className="font-mono font-semibold">Alt + 4</kbd>
          </div>
          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-1.5">
            <span>Typing Games</span>
            <kbd className="font-mono font-semibold">Alt + 5</kbd>
          </div>
          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 py-1.5">
            <span>3D Finger Guide</span>
            <kbd className="font-mono font-semibold">Alt + 7</kbd>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Windows Installer Build via GitHub Actions
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This repository includes <code className="font-mono">.github/workflows/build-windows.yml</code> and{' '}
          <code className="font-mono">electron-builder.yml</code> to automatically compile TypeScript, run unit tests, bundle Vite, and package both the 64-bit Windows Setup installer and Portable executable on GitHub&apos;s <code className="font-mono">windows-latest</code> runner.
        </p>
      </section>
    </div>
  );
};
