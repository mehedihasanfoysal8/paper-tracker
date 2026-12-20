import { createClient } from '@/lib/supabase/server';
import {
  AI_PROVIDER_PRESETS,
  DEFAULT_AI_SETTINGS,
  maskApiKey,
} from '@/lib/ai';
import { AIProviderId, AISettingsSummary, Workspace } from '@/lib/types';

export interface WorkspacePageContext {
  userId: string | null;
  userEmail: string | null;
  userName: string;
  userAvatarUrl: string | null;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  initialAISettings: AISettingsSummary;
}

export async function loadWorkspacePageContext(
  requestedWorkspaceId?: string
): Promise<WorkspacePageContext> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [workspacesRes, profileRes, aiSettingsRes] = await Promise.all([
    supabase
      .from('workspaces')
      .select('*')
      .order('created_at', { ascending: true }),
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

  const workspaces: Workspace[] = (workspacesRes.data ?? []) as Workspace[];
  const requested = requestedWorkspaceId
    ? workspaces.find((w) => w.id === requestedWorkspaceId)
    : undefined;

  const activeWorkspace: Workspace | null =
    requested ??
    (user
      ? workspaces.find((w) => w.kind === 'personal') ??
        workspaces.find((w) => w.kind !== 'template') ??
        workspaces[0] ??
        null
      : workspaces.find((w) => w.kind === 'template') ??
        workspaces[0] ??
        null);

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

  return {
    userId: user?.id ?? null,
    userEmail: user?.email ?? null,
    userName,
    userAvatarUrl,
    workspaces,
    activeWorkspace,
    initialAISettings,
  };
}
