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
  onToggleTheme: () => void;
  onChangeLanguage: (langId: LanguageId) => void;
  onChangeLayout: (layoutId: LayoutId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'lessons', label: 'Typing Lessons', icon: BookOpen },
  { id: 'practice', label: 'Practice', icon: PenTool },
  { id: 'test', label: 'Typing Test', icon: Timer },
  { id: 'games', label: 'Typing Games', icon: Gamepad2 },
  { id: 'keyboard', label: 'Virtual Keyboard', icon: Keyboard },
  { id: 'guide3d', label: '3D Finger Guide', icon: Hand },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'profiles', label: 'User Profiles', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: Info },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onNavigate,
  activeUser,
  theme,
  onToggleTheme,
  onChangeLanguage,
  onChangeLayout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const availableLayouts = getLayoutsForLanguage(activeUser.preferredLanguage);
  const activeLayoutMeta = KEYBOARD_LAYOUTS[activeUser.preferredLayout];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          Typing Master Pro
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Multilingual Offline Tutor
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Main navigation">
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
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onNavigate('profiles');
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors cursor-pointer"
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
            style={{ backgroundColor: activeUser.avatarColor }}
          >
            {activeUser.username.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {activeUser.username}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate capitalize">
              {activeUser.currentLevel} · {LANGUAGES[activeUser.preferredLanguage].name}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean Header Toolbar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {NAV_ITEMS.find((n) => n.id === activeSection)?.label ?? 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="global-lang-select" className="sr-only">
              Active language
            </label>
            <select
              id="global-lang-select"
              value={activeUser.preferredLanguage}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageId)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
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
              className="hidden sm:block h-9 max-w-[220px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            >
              {availableLayouts.map((ly) => (
                <option key={ly.id} value={ly.id}>
                  {ly.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
