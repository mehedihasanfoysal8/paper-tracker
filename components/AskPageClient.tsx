'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Database, Layers } from 'lucide-react';
import { AISettingsSummary, Paper, Workspace } from '@/lib/types';
import { TopNav, ActiveTab } from './TopNav';
import { WorkspaceAIPanel } from './WorkspaceAIPanel';
import { AISettingsModal } from './AISettingsModal';
import { Footer } from './Footer';

interface AskPageClientProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  papers: Paper[];
  datasetCount: number;
  initialPaperId: string;
  initialAISettings: AISettingsSummary;
  isSignedIn: boolean;
  userEmail: string | null;
  userName: string;
  userAvatarUrl: string | null;
}

export function AskPageClient({
  workspaces,
  activeWorkspace,
  papers,
  datasetCount,
  initialPaperId,
  initialAISettings,
  isSignedIn,
  userEmail,
  userName,
  userAvatarUrl,
}: AskPageClientProps) {
  const router = useRouter();
  const [selectedPaperId, setSelectedPaperId] = useState(initialPaperId);
  const [aiSettings, setAiSettings] =
    useState<AISettingsSummary>(initialAISettings);
  const [showAISettings, setShowAISettings] = useState(false);

  const selectedPaper = selectedPaperId
    ? papers.find((p) => p.id === selectedPaperId)
    : undefined;

  const handleSelectWorkspace = (wsId: string) => {
    router.push(`/ask?ws=${encodeURIComponent(wsId)}`);
  };

  const handleSelectTab = (tab: ActiveTab) => {
    router.push(
      `/?ws=${encodeURIComponent(activeWorkspace.id)}&tab=${encodeURIComponent(
        tab
      )}`
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--fg)]">
      <TopNav
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={handleSelectWorkspace}
        activeTab={null}
        onSelectTab={handleSelectTab}
        isAskPage
        userEmail={userEmail}
        userName={userName}
        userAvatarUrl={userAvatarUrl}
        hasApiKey={aiSettings.hasApiKey}
        onOpenAISettings={() => setShowAISettings(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row gap-4 min-h-0">
        {/* Left Scope Sidebar */}
        <aside className="w-full lg:w-72 shrink-0 space-y-3">
          <div className="pt-card rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--fg-muted)]">
                Active Scope
              </span>
              <Link
                href={`/?ws=${encodeURIComponent(activeWorkspace.id)}`}
                className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] underline"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Papers</span>
              </Link>
            </div>

            <div>
              <h1 className="text-sm font-semibold truncate">
                {activeWorkspace.name}
              </h1>
              <p className="text-xs text-[var(--fg-muted)] capitalize mt-0.5">
                {activeWorkspace.kind} workspace
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-[var(--border)] text-xs text-[var(--fg-muted)] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                {papers.length} paper{papers.length === 1 ? '' : 's'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Database className="w-3.5 h-3.5" />
                {datasetCount} dataset{datasetCount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
              <label
                htmlFor="ask-scope-paper"
                className="block text-[11px] font-medium text-[var(--fg-muted)]"
              >
                Context Filter
              </label>
              <select
                id="ask-scope-paper"
                value={selectedPaperId}
                onChange={(e) => setSelectedPaperId(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
              >
                <option value="">
                  All Papers & Datasets ({papers.length})
                </option>
                {papers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="hidden lg:block pt-card rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" />
              <span>Workspace Isolation</span>
            </div>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Responses are strictly grounded in{' '}
              <strong className="text-[var(--fg)]">
                {selectedPaper ? selectedPaper.title : activeWorkspace.name}
              </strong>
              . Switch workspaces in the top bar anytime to query a different
              team or personal collection.
            </p>
          </div>
        </aside>

        {/* Full-height AI Chat Panel */}
        <section className="flex-1 min-w-0 h-[calc(100dvh-230px)] lg:h-[calc(100dvh-165px)] pt-card rounded-xl p-4 sm:p-5 flex flex-col">
          <WorkspaceAIPanel
            key={`${activeWorkspace.id}:${selectedPaper?.id ?? 'all'}`}
            inline
            workspaceId={activeWorkspace.id}
            workspaceKind={activeWorkspace.kind}
            paperId={selectedPaper?.id}
            paperCount={selectedPaper ? 1 : papers.length}
            scopeTitle={
              selectedPaper ? selectedPaper.title : activeWorkspace.name
            }
            isSignedIn={isSignedIn}
            aiSettings={aiSettings}
            onOpenSettings={() => setShowAISettings(true)}
          />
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
