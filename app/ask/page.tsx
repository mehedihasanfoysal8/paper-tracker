import { Suspense } from 'react';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Ask AI',
  description:
    'Workspace-scoped streaming AI assistant grounded strictly in your personal or team research papers and datasets.',
};
import {
  AI_PROVIDER_PRESETS,
  DEFAULT_AI_SETTINGS,
  maskApiKey,
} from '@/lib/ai';
import {
  AIProviderId,
  AISettingsSummary,
  Paper,
  Workspace,
} from '@/lib/types';
import { AskPageClient } from '@/components/AskPageClient';

async function AskLoader({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string; paper?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: workspaceRows } = await supabase
    .from('workspaces')
    .select('*')
    .order('created_at', { ascending: true });

  const workspaces: Workspace[] = (workspaceRows ?? []) as Workspace[];

  const requestedWs = params.ws
    ? workspaces.find((w) => w.id === params.ws)
    : undefined;

  const activeWorkspace: Workspace | undefined =
    requestedWs ??
    (user
      ? workspaces.find((w) => w.kind === 'personal') ??
        workspaces.find((w) => w.kind !== 'template') ??
        workspaces[0]
      : workspaces.find((w) => w.kind === 'template') ?? workspaces[0]);

  if (!activeWorkspace) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-[var(--fg-muted)]">
        No workspaces found. Please check your database configuration.
      </div>
    );
  }

  const [papersRes, datasetsCountRes, aiSettingsRes, profileRes] =
    await Promise.all([
      supabase
        .from('papers')
        .select('*')
        .eq('workspace_id', activeWorkspace.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('datasets')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', activeWorkspace.id),
      user
        ? supabase
            .from('user_ai_settings')
            .select('provider, model, base_url, api_key')
            .eq('user_id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase
            .from('profiles')
            .select('display_name')
            .eq('id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const userName = (
    profileRes.data?.display_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    ''
  ).trim();

  const userAvatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  const papers = (papersRes.data ?? []) as Paper[];
  const initialPaperId =
    params.paper && papers.some((p) => p.id === params.paper)
      ? params.paper
      : '';

  const aiRow = aiSettingsRes.data;
  const aiProvider = (
    aiRow?.provider && aiRow.provider in AI_PROVIDER_PRESETS
      ? aiRow.provider
      : DEFAULT_AI_SETTINGS.provider
  ) as AIProviderId;

  const initialAISettings: AISettingsSummary = aiRow
    ? {
        provider: aiProvider,
        model: aiRow.model || AI_PROVIDER_PRESETS[aiProvider].defaultModel,
        baseUrl: aiRow.base_url || '',
        hasApiKey: Boolean(aiRow.api_key?.trim()),
        keyPreview: maskApiKey(aiRow.api_key),
      }
    : DEFAULT_AI_SETTINGS;

  return (
    <AskPageClient
      key={activeWorkspace.id}
      workspaces={workspaces}
      activeWorkspace={activeWorkspace}
      papers={papers}
      datasetCount={datasetsCountRes.count ?? 0}
      initialPaperId={initialPaperId}
      initialAISettings={initialAISettings}
      isSignedIn={Boolean(user)}
      userEmail={user?.email ?? null}
      userName={userName}
      userAvatarUrl={userAvatarUrl}
    />
  );
}

export default function AskPage({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string; paper?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-[var(--fg-muted)]">
          Loading Ask AI workspace...
        </div>
      }
    >
      <AskLoader searchParams={searchParams} />
    </Suspense>
  );
}
