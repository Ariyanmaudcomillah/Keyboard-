import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Gamepad2,
  Hand,
  Info,
  Keyboard,
  LayoutDashboard,
  Menu,
  Moon,
  PenTool,
  Settings,
  Sun,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getLayoutsForLanguage, KEYBOARD_LAYOUTS, LANGUAGES } from '../keyboard-layouts/languages';
import {
  LanguageId,
  LayoutId,
  NavSection,
  ThemeMode,
  UserProfile,
} from '../shared/types';

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  activeUser: UserProfile;
  theme: ThemeMode;
  soundEnabled: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onChangeLanguage: (langId: LanguageId) => void;
  onChangeLayout: (layoutId: LayoutId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'lessons', label: 'Typing Lessons', shortLabel: 'Lessons', icon: BookOpen },
  { id: 'practice', label: 'Practice', shortLabel: 'Practice', icon: PenTool },
  { id: 'test', label: 'Typing Test', shortLabel: 'Speed Test', icon: Timer },
  { id: 'games', label: 'Typing Games', shortLabel: 'Games', icon: Gamepad2 },
  { id: 'keyboard', label: 'Virtual Keyboard', shortLabel: 'Keyboard', icon: Keyboard },
  { id: 'guide3d', label: 'Finger Guide', shortLabel: 'Finger Guide', icon: Hand },
  { id: 'progress', label: 'My Progress', shortLabel: 'Progress', icon: BarChart3 },
  { id: 'certificates', label: 'Certificates', shortLabel: 'Certificates', icon: Award },
  { id: 'profiles', label: 'User Profiles', shortLabel: 'Profiles', icon: Users },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  { id: 'about', label: 'About', shortLabel: 'About', icon: Info },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onNavigate,
  activeUser,
  theme,
  soundEnabled,
  onToggleTheme,
  onToggleSound,
  onChangeLanguage,
  onChangeLayout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const availableLayouts = getLayoutsForLanguage(activeUser.preferredLanguage);
  const activeLayoutMeta = KEYBOARD_LAYOUTS[activeUser.preferredLayout];
  const activeLangMeta = LANGUAGES[activeUser.preferredLanguage];

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-[#0f172a] text-slate-900 dark:text-slate-100">
      {/* Desktop Top Title & Utility Bar */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#162033] border-b border-slate-200 dark:border-slate-700/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer group"
            >
              <span className="w-8 h-8 rounded-lg bg-sky-600/15 border border-sky-500/40 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                <Keyboard className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap leading-none">
                  Typing Master Pro
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block mt-0.5">
                  Offline Multilingual Touch Typing Studio
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="global-lang-select" className="sr-only">
              Active language
            </label>
            <select
              id="global-lang-select"
              value={activeUser.preferredLanguage}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageId)}
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111929] px-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              {Object.values(LANGUAGES).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>

            <label htmlFor="global-layout-select" className="sr-only">
              Active keyboard layout
            </label>
            <select
              id="global-layout-select"
              value={activeUser.preferredLayout}
              onChange={(e) => onChangeLayout(e.target.value as LayoutId)}
              title={activeLayoutMeta?.description}
              className="hidden sm:block h-8 max-w-[190px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111929] px-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 cursor-pointer"
            >
              {availableLayouts.map((ly) => (
                <option key={ly.id} value={ly.id}>
                  {ly.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              data-no-ui-sound="true"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundEnabled ? 'Sound Effects: ON' : 'Sound Effects: OFF'}
              className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border cursor-pointer shrink-0 transition-colors ${
                soundEnabled
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111929] text-slate-400 hover:text-slate-200'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              data-no-ui-sound="true"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111929] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profiles')}
              className="hidden md:flex items-center gap-2 h-8 pl-1.5 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111929] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                style={{ backgroundColor: activeUser.avatarColor }}
              >
                {activeUser.username.slice(0, 2).toUpperCase()}
              </span>
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[100px] truncate">
                {activeUser.username}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Single-Row Horizontal Navigation Strip */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:block bg-slate-50 dark:bg-[#121c2d] border-t border-slate-200 dark:border-slate-700/50"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-sky-400 text-sky-600 dark:text-sky-300 bg-sky-500/8'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-white dark:bg-[#162033] border-r border-slate-200 dark:border-slate-700 z-10 flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Typing Master Pro
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Workspace */}
      <main className="flex-1 px-4 sm:px-6 py-4 max-w-[1440px] w-full mx-auto">
        {children}
      </main>

      {/* Slim Desktop Status Footer */}
      <footer className="hidden sm:flex items-center justify-between px-6 py-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0b1220] border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 truncate">
            <span>Language: <strong className="text-slate-700 dark:text-slate-200">{activeLangMeta.name}</strong></span>
            <span>·</span>
            <span>Layout: <strong className="text-slate-700 dark:text-slate-200">{activeLayoutMeta?.name}</strong></span>
            <span>·</span>
            <span>Sound: <strong className={soundEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>{soundEnabled ? 'ON' : 'OFF'}</strong></span>
          </div>
          <div className="shrink-0">
            Press <kbd className="font-mono text-slate-700 dark:text-slate-200">Enter</kbd> on complete · <kbd className="font-mono text-slate-700 dark:text-slate-200">Esc</kbd> to Pause
          </div>
        </div>
      </footer>
    </div>
  );
};
