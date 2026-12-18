import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import {
  AuditLog,
  ChecklistItem,
  Dataset,
  Paper,
  Workspace,
  WorkspaceMember,
} from '@/lib/types';
import { TrackerApp } from '@/components/TrackerApp';

async function TrackerLoader({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string }>;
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

  const [papersRes, datasetsRes, checklistRes, membersRes, auditRes, profileRes] =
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
    ]);

  const userName =
    profileRes.data?.display_name || user?.email?.split('@')[0] || '';

  return (
    <TrackerApp
      key={activeWorkspace.id}
      initialWorkspaces={workspaces}
      initialActiveWorkspace={activeWorkspace}
      initialPapers={(papersRes.data ?? []) as Paper[]}
      initialDatasets={(datasetsRes.data ?? []) as Dataset[]}
      initialChecklist={(checklistRes.data ?? []) as ChecklistItem[]}
      initialMembers={(membersRes.data ?? []) as WorkspaceMember[]}
      initialAuditLogs={(auditRes.data ?? []) as AuditLog[]}
      currentUserId={user?.id ?? null}
      currentUserEmail={user?.email ?? null}
      currentUserName={userName}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ws?: string }>;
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
