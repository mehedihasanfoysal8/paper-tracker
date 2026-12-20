import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { AI_PROVIDER_PRESETS, DEFAULT_AI_SETTINGS, maskApiKey } from '@/lib/ai';
import {
  AIProviderId,
  AISettingsSummary,
  AuditLog,
  ChecklistItem,
  Dataset,
  Paper,
  Workspace,
  WorkspaceMember,
} from '@/lib/types';
import { TrackerApp } from '@/components/TrackerApp';
import { type ActiveTab } from '@/components/TopNav';

const VALID_TABS = new Set<ActiveTab>([
  'papers',
  'datasets',
  'checklist',
  'audit',
  'team',
]);

async function TrackerLoader({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string; tab?: string }>;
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

  const [papersRes, datasetsRes, checklistRes, membersRes, auditRes, profileRes, aiSettingsRes] =
    await Promise.all([
      supabase
        .from('papers')
        .select('*')
        .eq('workspace_id', activeWorkspace.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('datasets')
        .select('*')
        .eq('workspace_id', activeWorkspace.id)
        .order('name', { ascending: true }),
      supabase
        .from('checklist_items')
        .select('*')
        .eq('workspace_id', activeWorkspace.id)
        .order('sort_order', { ascending: true }),
      user && activeWorkspace.kind !== 'template'
        ? supabase
            .from('workspace_members')
            .select('*')
            .eq('workspace_id', activeWorkspace.id)
            .order('joined_at', { ascending: true })
        : Promise.resolve({ data: [] }),
      user && activeWorkspace.kind !== 'template'
        ? supabase
            .from('audit_logs')
            .select('*')
            .eq('workspace_id', activeWorkspace.id)
            .order('created_at', { ascending: false })
            .limit(250)
        : Promise.resolve({ data: [] }),
      user
        ? supabase
            .from('profiles')
            .select('display_name')
            .eq('id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase
            .from('user_ai_settings')
            .select('provider, model, base_url, api_key')
            .eq('user_id', user.id)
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

  const initialTab: ActiveTab =
    params.tab && VALID_TABS.has(params.tab as ActiveTab)
      ? (params.tab as ActiveTab)
      : 'papers';

  return (
    <TrackerApp
      key={activeWorkspace.id}
      initialTab={initialTab}
      initialWorkspaces={workspaces}
      initialActiveWorkspace={activeWorkspace}
      initialPapers={(papersRes.data ?? []) as Paper[]}
      initialDatasets={(datasetsRes.data ?? []) as Dataset[]}
      initialChecklist={(checklistRes.data ?? []) as ChecklistItem[]}
      initialMembers={(membersRes.data ?? []) as WorkspaceMember[]}
      initialAuditLogs={(auditRes.data ?? []) as AuditLog[]}
      initialAISettings={initialAISettings}
      currentUserId={user?.id ?? null}
      currentUserEmail={user?.email ?? null}
      currentUserName={userName}
      currentUserAvatarUrl={userAvatarUrl}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string; tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-[var(--fg-muted)]">
          Loading workspace...
        </div>
      }
    >
      <TrackerLoader searchParams={searchParams} />
    </Suspense>
  );
}
