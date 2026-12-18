'use client';

import Link from 'next/link';
import {
  BookOpen,
  CheckSquare,
  Database,
  History,
  KeyRound,
  LogIn,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { Workspace } from '@/lib/types';
import { useTheme } from './ThemeProvider';

export type ActiveTab = 'papers' | 'datasets' | 'checklist' | 'audit' | 'team';

interface TopNavProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  onSelectWorkspace: (wsId: string) => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userEmail: string | null;
  hasApiKey: boolean;
  onOpenAISettings: () => void;
  onOpenWorkspaceAI: () => void;
}

export function TopNav({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  activeTab,
  onSelectTab,
  userEmail,
  hasApiKey,
  onOpenAISettings,
  onOpenWorkspaceAI,
}: TopNavProps) {
  const { theme, toggleTheme } = useTheme();

  const userInitial = userEmail ? userEmail.charAt(0).toUpperCase() : '';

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
          <button
            type="button"
            onClick={onOpenWorkspaceAI}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
            title="Ask AI about papers using your personal API key"
            aria-label="Ask AI"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>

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
                className="hidden lg:inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--fg-muted)] max-w-[170px]"
                title={userEmail}
              >
                <span className="w-4 h-4 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 inline-flex items-center justify-center text-[10px] font-semibold shrink-0">
                  {userInitial}
                </span>
                <span className="truncate">{userEmail}</span>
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
          const isActive = activeTab === tab.id;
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
