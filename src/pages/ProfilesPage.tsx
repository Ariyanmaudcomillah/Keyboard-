import React, { useState } from 'react';
import { Check, Trash2, UserPlus } from 'lucide-react';
import { LANGUAGES } from '../keyboard-layouts/languages';
import { LanguageId, LayoutId, UserProfile } from '../shared/types';

interface ProfilesPageProps {
  users: UserProfile[];
  activeUserId: string;
  onSelectUser: (userId: string) => void;
  onCreateUser: (input: {
    username: string;
    avatarColor: string;
    preferredLanguage: LanguageId;
    preferredLayout: LayoutId;
  }) => Promise<void>;
  onDeleteUser: (userId: string) => Promise<void>;
}

const AVATAR_COLORS = ['#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0f172a'];

export const ProfilesPage: React.FC<ProfilesPageProps> = ({
  users,
  activeUserId,
  onSelectUser,
  onCreateUser,
  onDeleteUser,
}) => {
  const [username, setUsername] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageId>('en');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = username.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a profile username.');
      return;
    }
    setCreating(true);
    try {
      await onCreateUser({
        username: trimmed,
        avatarColor,
        preferredLanguage,
        preferredLayout: LANGUAGES[preferredLanguage].defaultLayoutId,
      });
      setUsername('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create profile.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Local User Profiles ({users.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Multiple learners on the same Windows PC keep separate lessons, tests, game scores, and settings offline.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((u) => {
            const isActive = u.id === activeUserId;
            return (
              <div
                key={u.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0"
                    style={{ backgroundColor: u.avatarColor }}
                  >
                    {u.username.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {u.username}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {LANGUAGES[u.preferredLanguage].name} · {u.currentLevel} · Created{' '}
                      {new Date(u.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 px-2.5 py-1">
                      <Check className="w-3.5 h-3.5" />
                      Active Profile
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectUser(u.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Switch Profile
                    </button>
                  )}

                  {users.length > 1 ? (
                    <button
                      type="button"
                      aria-label={`Delete profile ${u.username}`}
                      onClick={() => void onDeleteUser(u.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 h-fit"
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Create New Local Profile
        </h3>

        {errorMsg ? (
          <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="new-profile-username"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Username
          </label>
          <input
            id="new-profile-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. Tariq, Nusrat, Ali"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="new-profile-lang"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Starting Language
          </label>
          <select
            id="new-profile-lang"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as LanguageId)}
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
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Avatar Accent Color
          </div>
          <div className="flex items-center gap-2">
            {AVATAR_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Select color ${color}`}
                onClick={() => setAvatarColor(color)}
                style={{ backgroundColor: color }}
                className={`w-7 h-7 rounded-full cursor-pointer ${
                  avatarColor === color ? 'ring-2 ring-offset-2 ring-sky-500' : ''
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          {creating ? 'Creating...' : 'Create Profile'}
        </button>
      </form>
    </div>
  );
};
