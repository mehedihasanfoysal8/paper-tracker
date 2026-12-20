'use client';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ExternalLink,
  Globe,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_SOURCE_IDS,
  PAPER_SOURCES,
  PaperSource,
  SourceCategory,
} from '@/lib/paper-sources';
import { AISettingsSummary, Workspace } from '@/lib/types';
import { TopNav, ActiveTab } from './TopNav';
import { AISettingsModal } from './AISettingsModal';
import { Footer } from './Footer';

interface SearchPaperClientProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  initialAISettings: AISettingsSummary;
  isSignedIn: boolean;
  userEmail: string | null;
  userName: string;
  userAvatarUrl: string | null;
}

const SOURCES_STORAGE_KEY = 'pt-search-sources-v2';
const RECENT_STORAGE_KEY = 'pt-recent-paper-searches';
const STORAGE_EVENT = 'pt-search-storage-change';

const CATEGORIES: Array<'All' | SourceCategory> = [
  'All',
  'General & Publishers',
  'CS & AI',
  'Open Access & Preprints',
  'Biomedical & Social',
];

const EXAMPLE_QUERIES = [
  'Find agent ai research paper',
  'Explainable AI lung cancer SHAP LIME',
  'Vision transformer medical image segmentation',
  'Retrieval augmented generation survey',
];

function subscribeStorage(cb: () => void) {
  window.addEventListener(STORAGE_EVENT, cb);
  return () => window.removeEventListener(STORAGE_EVENT, cb);
}

function getSelectedSourcesRaw(): string {
  try {
    return localStorage.getItem(SOURCES_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function getRecentSearchesRaw(): string {
  try {
    return localStorage.getItem(RECENT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function SearchPaperClient({
  workspaces,
  activeWorkspace,
  initialAISettings,
  isSignedIn,
  userEmail,
  userName,
  userAvatarUrl,
}: SearchPaperClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [exactPhrase, setExactPhrase] = useState(false);
  const [category, setCategory] = useState<'All' | SourceCategory>('All');
  const [launchedLinks, setLaunchedLinks] = useState<
    Array<{ source: PaperSource; url: string; opened: boolean }>
  >([]);
  const [popupWarning, setPopupWarning] = useState(false);
  const [aiSettings, setAiSettings] =
    useState<AISettingsSummary>(initialAISettings);
  const [showAISettings, setShowAISettings] = useState(false);

  const selectedRaw = useSyncExternalStore(
    subscribeStorage,
    getSelectedSourcesRaw,
    () => ''
  );
  const recentRaw = useSyncExternalStore(
    subscribeStorage,
    getRecentSearchesRaw,
    () => ''
  );

  const selectedIds: string[] = (() => {
    if (!selectedRaw) return DEFAULT_SOURCE_IDS;
    try {
      const parsed = JSON.parse(selectedRaw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // Fallback to default
    }
    return DEFAULT_SOURCE_IDS;
  })();

  const recentQueries: string[] = (() => {
    if (!recentRaw) return [];
    try {
      const parsed = JSON.parse(recentRaw);
      if (Array.isArray(parsed)) return parsed.slice(0, 6);
    } catch {
      // Ignore
    }
    return [];
  })();

  const saveSelectedIds = (ids: string[]) => {
    try {
      localStorage.setItem(SOURCES_STORAGE_KEY, JSON.stringify(ids));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const pushRecentQuery = (q: string) => {
    const next = [q, ...recentQueries.filter((x) => x !== q)].slice(0, 6);
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleSource = (id: string) => {
    if (selectedIds.includes(id)) {
      saveSelectedIds(selectedIds.filter((x) => x !== id));
    } else {
      saveSelectedIds([...selectedIds, id]);
    }
  };

  const visibleSources =
    category === 'All'
      ? PAPER_SOURCES
      : PAPER_SOURCES.filter((s) => s.category === category);

  const selectedSources = PAPER_SOURCES.filter((s) =>
    selectedIds.includes(s.id)
  );

  const categoryCount = (cat: 'All' | SourceCategory) =>
    cat === 'All'
      ? PAPER_SOURCES.length
      : PAPER_SOURCES.filter((s) => s.category === cat).length;

  const runSearch = (rawInput?: string) => {
    const trimmed = (rawInput ?? query).trim();
    if (!trimmed || selectedSources.length === 0) return;

    const finalQuery = exactPhrase ? `"${trimmed}"` : trimmed;
    const cleanYear = /^\d{4}$/.test(yearFrom.trim())
      ? yearFrom.trim()
      : undefined;

    const results: Array<{
      source: PaperSource;
      url: string;
      opened: boolean;
    }> = [];
    let blockedCount = 0;

    for (const source of selectedSources) {
      const url = source.buildUrl(finalQuery, cleanYear);
      const win = window.open(url, '_blank');
      if (win) {
        try {
          win.opener = null;
        } catch {
          // Ignore cross-origin opener restriction
        }
        results.push({ source, url, opened: true });
      } else {
        blockedCount += 1;
        results.push({ source, url, opened: false });
      }
    }

    setLaunchedLinks(results);
    pushRecentQuery(trimmed);
    setPopupWarning(blockedCount > 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--fg)]">
      <TopNav
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={(wsId) =>
          router.push(`/search-paper?ws=${encodeURIComponent(wsId)}`)
        }
        activeTab={null}
        onSelectTab={(tab: ActiveTab) =>
          router.push(
            `/?ws=${encodeURIComponent(
              activeWorkspace.id
            )}&tab=${encodeURIComponent(tab)}`
          )
        }
        isSearchPage
        userEmail={userEmail}
        userName={userName}
        userAvatarUrl={userAvatarUrl}
        hasApiKey={aiSettings.hasApiKey}
        onOpenAISettings={() => setShowAISettings(true)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-semibold">
              Search Research Papers
            </h1>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)]">
              Enter your topic once, choose any academic libraries below, and
              launch searches directly in new tabs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <span className="pt-card rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5 font-mono">
              <Globe className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
              <strong>{PAPER_SOURCES.length}</strong>
              <span className="text-[var(--fg-muted)]">Total Libraries</span>
            </span>
            <span className="pt-card rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5 font-mono">
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <strong>{selectedSources.length}</strong>
              <span className="text-[var(--fg-muted)]">Selected</span>
            </span>
          </div>
        </div>

        {/* Search Input Card */}
        <section className="pt-card rounded-xl p-4 sm:p-5 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search research paper... (e.g. Find agent ai research paper)"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-neutral-500"
                />
              </div>

              <button
                type="submit"
                disabled={!query.trim() || selectedSources.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-5 py-2.5 text-xs sm:text-sm font-medium hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>Search ({selectedSources.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={exactPhrase}
                  onChange={(e) => setExactPhrase(e.target.checked)}
                />
                <span>Exact phrase (&quot;...&quot;)</span>
              </label>

              <div className="inline-flex items-center gap-1.5">
                <label htmlFor="search-year-from">From year:</label>
                <input
                  id="search-year-from"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={yearFrom}
                  onChange={(e) => setYearFrom(e.target.value)}
                  placeholder="e.g. 2023"
                  className="w-20 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-1 text-xs font-mono focus:outline-none focus:border-neutral-500"
                />
              </div>
            </div>
          </form>

          {/* Example / Recent chips */}
          <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-[var(--fg-muted)] mr-1 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              {recentQueries.length > 0 ? 'Recent:' : 'Try:'}
            </span>
            {(recentQueries.length > 0 ? recentQueries : EXAMPLE_QUERIES).map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQuery(item);
                    runSearch(item);
                  }}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
                >
                  {item}
                </button>
              )
            )}
          </div>
        </section>

        {/* Direct Links / Pop-up fallback panel */}
        {launchedLinks.length > 0 && (
          <section className="pt-card rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                Search Results Links (
                {launchedLinks.filter((l) => l.opened).length}/
                {launchedLinks.length} opened)
              </h2>
              {popupWarning && (
                <button
                  type="button"
                  onClick={() => runSearch()}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  Retry Open All
                </button>
              )}
            </div>

            {popupWarning && (
              <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                Chrome blocks opening more than 1 tab at once by default. Look
                at the right side of your browser address bar, click the{' '}
                <strong>Pop-up blocked</strong> icon → choose{' '}
                <strong>Always allow pop-ups and redirects</strong> → click{' '}
                <strong>Done</strong> → then click{' '}
                <strong>Retry Open All</strong> (or click the blocked links
                below individually).
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {launchedLinks.map(({ source, url, opened }) => (
                <a
                  key={source.id}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    opened
                      ? 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                      : 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  {opened && (
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span>{source.name}</span>
                  <ExternalLink className="w-3 h-3 text-[var(--fg-muted)]" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Academic Databases Multi-Select */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer tabular-nums ${
                    category === cat
                      ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-medium'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {cat} ({categoryCount(cat)})
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  saveSelectedIds(PAPER_SOURCES.map((s) => s.id))
                }
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                Select All ({PAPER_SOURCES.length})
              </button>
              <button
                type="button"
                onClick={() => saveSelectedIds(DEFAULT_SOURCE_IDS)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Default</span>
              </button>
              <button
                type="button"
                onClick={() => saveSelectedIds([])}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleSources.map((source) => {
              const checked = selectedIds.includes(source.id);
              return (
                <button
                  key={source.id}
                  type="button"
                  onClick={() => toggleSource(source.id)}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer flex items-start gap-3 active:scale-[0.99] ${
                    checked
                      ? 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg)] shadow-[var(--card-shadow)]'
                      : 'border-[var(--border)] bg-[var(--bg)]/80 hover:bg-[var(--bg)] hover:border-neutral-400 dark:hover:border-neutral-600'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-neutral-900 dark:bg-neutral-100 border-neutral-900 dark:border-neutral-100 text-white dark:text-neutral-900'
                        : 'border-[var(--border)]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-heading text-sm font-semibold leading-snug">
                        {source.name}
                      </span>
                      <span className="shrink-0 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--fg-muted)]">
                        {source.category.split(' ')[0]}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--fg-muted)] truncate">
                      {source.domain}
                    </div>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      {source.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <Footer workspaceName={activeWorkspace.name} />

      {showAISettings && (
        <AISettingsModal
          initialSettings={aiSettings}
          isSignedIn={isSignedIn}
          onSaved={(next) => setAiSettings(next)}
          onClose={() => setShowAISettings(false)}
        />
      )}
    </div>
  );
}
