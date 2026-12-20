'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  BookOpen,
  CheckSquare,
  Database,
  History,
  KeyRound,
  LogIn,
  LogOut,
  Moon,
  Search,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { Workspace } from '@/lib/types';
import { useTheme } from './ThemeProvider';

export type ActiveTab = 'papers' | 'datasets' | 'checklist' | 'audit' | 'team';

interface TopNavProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  onSelectWorkspace: (wsId: string) => void;
  activeTab: ActiveTab | null;
  onSelectTab: (tab: ActiveTab) => void;
  isAskPage?: boolean;
  isSearchPage?: boolean;
  userEmail: string | null;
  userName?: string | null;
  userAvatarUrl?: string | null;
  hasApiKey: boolean;
  onOpenAISettings: () => void;
}

export function TopNav({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  activeTab,
  onSelectTab,
  isAskPage = false,
  isSearchPage = false,
  userEmail,
  userName,
  userAvatarUrl,
  hasApiKey,
  onOpenAISettings,
}: TopNavProps) {
  const { theme, toggleTheme } = useTheme();
  const [imgError, setImgError] = useState(false);

  const trimmedName = (userName ?? '').trim();
  const firstLetter = trimmedName ? trimmedName.charAt(0).toUpperCase() : '';

  const tabs: {
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'papers',
      label: 'Papers',
      mobileLabel: 'Papers',
      icon: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'datasets',
      label: 'Datasets',
      mobileLabel: 'Datasets',
      icon: <Database className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'checklist',
      label: 'Checklist',
      mobileLabel: 'Checklist',
      icon: <CheckSquare className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'audit',
      label: 'Audit Log',
      mobileLabel: 'Audit',
      icon: <History className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'team',
      label: 'Workspaces & Team',
      mobileLabel: 'Team',
      icon: <Users className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-6 h-6 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 inline-flex items-center justify-center font-heading text-[11px] font-bold tracking-tighter">
              PT
            </span>
            <span className="font-heading font-semibold text-sm tracking-tight whitespace-nowrap">
              Paper Tracker
            </span>
          </div>
          <span className="hidden sm:inline text-[var(--border)]">/</span>
          <select
            aria-label="Active workspace"
            value={activeWorkspace.id}
            onChange={(e) => onSelectWorkspace(e.target.value)}
            className="hidden sm:block min-w-0 flex-1 max-w-[270px] truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors focus:outline-none focus:border-neutral-500 cursor-pointer"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} ({ws.kind})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href={`/search-paper?ws=${encodeURIComponent(activeWorkspace.id)}`}
            className={`inline-flex items-center gap-1.5 rounded-md border p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors ${
              isSearchPage
                ? 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg-subtle)]'
                : 'border-[var(--border)] bg-[var(--bg)]'
            }`}
            title="Search research papers across Google Scholar, ACM, IEEE, arXiv"
            aria-label="Search Paper"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Search Paper</span>
          </Link>

          <Link
            href="/api-guide"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors"
            title="How to get your AI API Key"
            aria-label="API Key Guide"
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span className="hidden md:inline">API Guide</span>
          </Link>

          {activeWorkspace.kind !== 'template' && (
            <Link
              href={`/ask?ws=${encodeURIComponent(activeWorkspace.id)}`}
              className={`inline-flex items-center gap-1.5 rounded-md border p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors ${
                isAskPage
                  ? 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg-subtle)]'
                  : 'border-[var(--border)] bg-[var(--bg)]'
              }`}
              title="Open dedicated Ask AI page"
              aria-label="Ask AI"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask AI</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onOpenAISettings}
            className={`inline-flex items-center gap-1.5 rounded-md border p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors cursor-pointer ${
              hasApiKey
                ? 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg-subtle)]'
                : 'border-[var(--border)] bg-[var(--bg)]'
            }`}
            title="Configure personal AI API key"
            aria-label="Personal AI API Key"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
              {hasApiKey ? 'Key Set' : 'API Key'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="inline-flex items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg)] p-2 sm:p-1.5 hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>

          {userEmail ? (
            <div className="flex items-center gap-1.5 pl-1">
              <div
                className="relative group inline-flex items-center justify-center shrink-0"
                title={userEmail}
                aria-label={userEmail}
              >
                {userAvatarUrl && !imgError ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={userAvatarUrl}
                    alt={trimmedName || userEmail}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-7 h-7 rounded-full object-cover border border-[var(--border)]"
                  />
                ) : firstLetter ? (
                  <span className="w-7 h-7 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 inline-flex items-center justify-center text-xs font-semibold border border-[var(--border)] select-none">
                    {firstLetter}
                  </span>
                ) : (
                  <span className="w-7 h-7 rounded-full border border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] inline-flex items-center justify-center">
                    <User className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 z-40 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-mono text-[var(--fg)] shadow-md">
                  {userEmail}
                </span>
              </div>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile workspace selector row */}
      <div className="sm:hidden px-3 pb-2">
        <select
          aria-label="Active workspace on mobile"
          value={activeWorkspace.id}
          onChange={(e) => onSelectWorkspace(e.target.value)}
          className="w-full truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] focus:outline-none focus:border-neutral-500"
        >
          {workspaces.map((ws) => (
            <option key={ws.id} value={ws.id}>
              {ws.name} ({ws.kind})
            </option>
          ))}
        </select>
      </div>

      <nav className="max-w-7xl mx-auto px-1.5 sm:px-6 grid grid-cols-5 sm:flex items-center sm:gap-1 border-t border-[var(--border)]">
        {tabs.map((tab) => {
          const isActive = !isAskPage && !isSearchPage && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 px-1 sm:px-3 py-2.5 text-[11px] sm:text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-neutral-900 dark:border-neutral-100 text-[var(--fg)]'
                  : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {tab.icon}
              <span className="sm:hidden truncate">{tab.mobileLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
