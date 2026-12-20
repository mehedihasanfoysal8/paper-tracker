import { Suspense } from 'react';
import type { Metadata } from 'next';
import { loadWorkspacePageContext } from '@/lib/workspace-loader';
import { SearchPaperClient } from '@/components/SearchPaperClient';

export const metadata: Metadata = {
  title: 'Search Research Papers',
  description:
    'Search across 24 academic libraries including Google Scholar, ACM Digital Library, IEEE Xplore, arXiv, and Semantic Scholar.',
};

async function SearchPaperLoader({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string }>;
}) {
  const params = await searchParams;
  const ctx = await loadWorkspacePageContext(params.ws);

  if (!ctx.activeWorkspace) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-[var(--fg-muted)]">
        No workspaces found. Please check your database configuration.
      </div>
    );
  }

  return (
    <SearchPaperClient
      key={ctx.activeWorkspace.id}
      workspaces={ctx.workspaces}
      activeWorkspace={ctx.activeWorkspace}
      initialAISettings={ctx.initialAISettings}
      isSignedIn={Boolean(ctx.userId)}
      userEmail={ctx.userEmail}
      userName={ctx.userName}
      userAvatarUrl={ctx.userAvatarUrl}
    />
  );
}

export default function SearchPaperPage({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-[var(--fg-muted)]">
          Loading paper search...
        </div>
      }
    >
      <SearchPaperLoader searchParams={searchParams} />
    </Suspense>
  );
}
