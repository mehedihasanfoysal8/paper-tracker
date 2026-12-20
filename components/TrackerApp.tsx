'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ImportedPaperPayload } from '@/lib/csv';
import {
  AISettingsSummary,
  AuditLog,
  ChecklistItem,
  Dataset,
  MemberRole,
  Paper,
  ReadingStatus,
  Workspace,
  WorkspaceMember,
} from '@/lib/types';
import { TopNav, ActiveTab } from './TopNav';
import { PapersView } from './PapersView';
import { PaperDrawer } from './PaperDrawer';
import { PaperFormModal, PaperFormValues } from './PaperFormModal';
import { DatasetsView } from './DatasetsView';
import { ChecklistView } from './ChecklistView';
import { AuditLogView } from './AuditLogView';
import { TeamSettingsView } from './TeamSettingsView';
import { AISettingsModal } from './AISettingsModal';
import { CompareModal } from './CompareModal';
import { ImportModal } from './ImportModal';

interface TrackerAppProps {
  initialTab?: ActiveTab;
  initialWorkspaces: Workspace[];
  initialActiveWorkspace: Workspace;
  initialPapers: Paper[];
  initialDatasets: Dataset[];
  initialChecklist: ChecklistItem[];
  initialMembers: WorkspaceMember[];
  initialAuditLogs: AuditLog[];
  initialAISettings: AISettingsSummary;
  currentUserId: string | null;
  currentUserEmail: string | null;
  currentUserName: string;
  currentUserAvatarUrl: string | null;
}

export function TrackerApp({
  initialTab = 'papers',
  initialWorkspaces,
  initialActiveWorkspace,
  initialPapers,
  initialDatasets,
  initialChecklist,
  initialMembers,
  initialAuditLogs,
  initialAISettings,
  currentUserId,
  currentUserEmail,
  currentUserName,
  currentUserAvatarUrl,
}: TrackerAppProps) {
  const router = useRouter();
  const supabase = createClient();

  const [workspaces, setWorkspaces] = useState<Workspace[]>(initialWorkspaces);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace>(
    initialActiveWorkspace
  );
  const [papers, setPapers] = useState<Paper[]>(initialPapers);
  const [datasets, setDatasets] = useState<Dataset[]>(initialDatasets);
  const [checklist, setChecklist] =
    useState<ChecklistItem[]>(initialChecklist);
  const [members, setMembers] = useState<WorkspaceMember[]>(initialMembers);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialAuditLogs);

  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);
  const [datasetFilter, setDatasetFilter] = useState('');
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null);
  const [editingPaper, setEditingPaper] = useState<Paper | null>(null);
  const [showPaperForm, setShowPaperForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [comparePapers, setComparePapers] = useState<Paper[] | null>(null);
  const [showAISettings, setShowAISettings] = useState(false);
  const [aiSettings, setAiSettings] =
    useState<AISettingsSummary>(initialAISettings);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const myMembership = members.find((m) => m.user_id === currentUserId);
  const canEdit =
    Boolean(currentUserId) &&
    activeWorkspace.kind !== 'template' &&
    (myMembership?.role === 'owner' || myMembership?.role === 'editor');
  const canDeleteAuditLogs =
    Boolean(currentUserId) &&
    activeWorkspace.kind !== 'template' &&
    activeWorkspace.owner_id === currentUserId;

  const refreshMembers = async () => {
    if (!currentUserId || activeWorkspace.kind === 'template') return;
    const { data } = await supabase
      .from('workspace_members')
      .select('*')
      .eq('workspace_id', activeWorkspace.id)
      .order('joined_at', { ascending: true });
    if (data) {
      setMembers(data as WorkspaceMember[]);
    }
  };

  const refreshAuditLogs = async () => {
    if (!currentUserId || activeWorkspace.kind === 'template') return;
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .eq('workspace_id', activeWorkspace.id)
      .order('created_at', { ascending: false })
      .limit(250);
    if (data) {
      setAuditLogs(data as AuditLog[]);
    }
  };

  const handleDeleteAuditLog = async (logId: string) => {
    if (!canDeleteAuditLogs) return;
    const { error } = await supabase
      .from('audit_logs')
      .delete()
      .eq('id', logId);
    if (error) {
      showToast(error.message);
      return;
    }
    setAuditLogs((prev) => prev.filter((l) => l.id !== logId));
    showToast('Audit log entry deleted.');
  };

  const handleClearAllAuditLogs = async () => {
    if (!canDeleteAuditLogs) return;
    const { error } = await supabase
      .from('audit_logs')
      .delete()
      .eq('workspace_id', activeWorkspace.id);
    if (error) {
      showToast(error.message);
      return;
    }
    setAuditLogs([]);
    showToast('All audit logs cleared.');
  };

  const handleSelectWorkspace = (wsId: string) => {
    setDatasetFilter('');
    router.push(`/?ws=${encodeURIComponent(wsId)}`);
  };

  const handleSavePaper = async (
    values: PaperFormValues,
    existingId?: string
  ) => {
    if (!currentUserId) throw new Error('Sign in required.');

    const payload = {
      workspace_id: activeWorkspace.id,
      assigned_person: values.assigned_person.trim(),
      title: values.title.trim(),
      paper_link: values.paper_link.trim() || null,
      pdf_status: values.pdf_status.trim() || 'Pending',
      reading_status: values.reading_status,
      research_gap: values.research_gap.trim() || null,
      used_dataset: values.used_dataset.trim() || null,
      dataset_id: values.dataset_id || null,
      summary_repo: values.summary_repo.trim() || null,
      remarks: values.remarks.trim() || null,
      q1: values.q1.trim() || null,
      q2: values.q2.trim() || null,
      q3: values.q3.trim() || null,
      q4: values.q4.trim() || null,
      q5: values.q5.trim() || null,
      q6: values.q6.trim() || null,
      q7: values.q7.trim() || null,
      q8: values.q8.trim() || null,
      q9: values.q9.trim() || null,
      custom_answers: Object.fromEntries(
        Object.entries(values.custom_answers)
          .map(([k, v]) => [k, v.trim()])
          .filter(([, v]) => v.length > 0)
      ),
    };

    if (existingId) {
      const { data, error } = await supabase
        .from('papers')
        .update(payload)
        .eq('id', existingId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      setPapers((prev) => prev.map((p) => (p.id === existingId ? data : p)));
      if (selectedPaper?.id === existingId) setSelectedPaper(data);
      void refreshAuditLogs();
      showToast('Paper updated.');
    } else {
      const { data, error } = await supabase
        .from('papers')
        .insert({ ...payload, created_by: currentUserId })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      setPapers((prev) => [data, ...prev]);
      void refreshAuditLogs();
      showToast('Paper added.');
    }
  };

  const handleDeletePaper = async (paperId: string) => {
    const { error } = await supabase.from('papers').delete().eq('id', paperId);
    if (error) {
      showToast(error.message);
      return;
    }
    setPapers((prev) => prev.filter((p) => p.id !== paperId));
    setSelectedPaper(null);
    void refreshAuditLogs();
    showToast('Paper deleted.');
  };

  const handleToggleChecklist = async (paper: Paper, itemId: string) => {
    if (!canEdit) return;
    const current = paper.checklist_checked ?? [];
    const next = current.includes(itemId)
      ? current.filter((x) => x !== itemId)
      : [...current, itemId];

    const { data, error } = await supabase
      .from('papers')
      .update({ checklist_checked: next })
      .eq('id', paper.id)
      .select('*')
      .single();

    if (error) {
      showToast(error.message);
      return;
    }
    setPapers((prev) => prev.map((p) => (p.id === paper.id ? data : p)));
    if (selectedPaper?.id === paper.id) setSelectedPaper(data);
    void refreshAuditLogs();
  };

  const handleQuickStatusChange = async (
    paperId: string,
    status: ReadingStatus
  ) => {
    if (!canEdit) return;
    const { data, error } = await supabase
      .from('papers')
      .update({ reading_status: status })
      .eq('id', paperId)
      .select('*')
      .single();

    if (error) {
      showToast(error.message);
      return;
    }
    setPapers((prev) => prev.map((p) => (p.id === paperId ? data : p)));
    if (selectedPaper?.id === paperId) setSelectedPaper(data);
    void refreshAuditLogs();
    showToast(`Status updated to ${status}.`);
  };

  const handleImportPapers = async (rows: ImportedPaperPayload[]) => {
    if (!currentUserId) throw new Error('Sign in required.');
    const inserts = rows.map((r) => ({
      ...r,
      workspace_id: activeWorkspace.id,
      created_by: currentUserId,
    }));
    const { data, error } = await supabase
      .from('papers')
      .insert(inserts)
      .select('*');
    if (error) throw new Error(error.message);
    if (data) {
      setPapers((prev) => [...data, ...prev]);
      void refreshAuditLogs();
      showToast(`Imported ${data.length} paper(s).`);
    }
  };

  const handleAddDataset = async (payload: {
    name: string;
    link: string;
    remarks: string;
  }) => {
    if (!currentUserId) return;
    const { data, error } = await supabase
      .from('datasets')
      .insert({
        workspace_id: activeWorkspace.id,
        name: payload.name,
        link: payload.link || null,
        remarks: payload.remarks || null,
        created_by: currentUserId,
      })
      .select('*')
      .single();
    if (error) {
      showToast(error.message);
      return;
    }
    setDatasets((prev) => [...prev, data]);
    void refreshAuditLogs();
    showToast('Dataset added.');
  };

  const handleDeleteDataset = async (datasetId: string) => {
    const { error } = await supabase
      .from('datasets')
      .delete()
      .eq('id', datasetId);
    if (error) {
      showToast(error.message);
      return;
    }
    setDatasets((prev) => prev.filter((d) => d.id !== datasetId));
    void refreshAuditLogs();
    showToast('Dataset deleted.');
  };

  const handleAddChecklistItem = async (payload: {
    section: 'writing_considerations' | 'reading_questions';
    code: string;
    title: string;
    description: string;
  }) => {
    const maxOrder = checklist
      .filter((c) => c.section === payload.section)
      .reduce((m, c) => Math.max(m, c.sort_order), 0);

    const { data, error } = await supabase
      .from('checklist_items')
      .insert({
        workspace_id: activeWorkspace.id,
        section: payload.section,
        code: payload.code || null,
        title: payload.title,
        description: payload.description || null,
        sort_order: maxOrder + 1,
        is_predefined: false,
      })
      .select('*')
      .single();

    if (error) {
      showToast(error.message);
      return;
    }
    setChecklist((prev) => [...prev, data]);
    void refreshAuditLogs();
    showToast('Checklist item added.');
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    const target = checklist.find((c) => c.id === itemId);
    if (target?.is_predefined) {
      showToast('Predefined checklist items cannot be deleted.');
      return;
    }
    const { error } = await supabase
      .from('checklist_items')
      .delete()
      .eq('id', itemId);
    if (error) {
      showToast(error.message);
      return;
    }
    setChecklist((prev) => prev.filter((c) => c.id !== itemId));
    void refreshAuditLogs();
  };

  const handleCreateWorkspace = async (
    name: string,
    kind: 'personal' | 'team'
  ) => {
    const { data, error } = await supabase.rpc('create_workspace', {
      ws_name: name,
      ws_kind: kind,
    });
    if (error) throw new Error(error.message);
    router.push(`/?ws=${encodeURIComponent(data.id)}`);
    router.refresh();
  };

  const handleJoinTeam = async (code: string) => {
    const { data, error } = await supabase.rpc('join_team_by_code', {
      code,
    });
    if (error) throw new Error(error.message);
    router.push(`/?ws=${encodeURIComponent(data.id)}`);
    router.refresh();
  };

  const handleRegenerateInvite = async (wsId: string) => {
    const { data, error } = await supabase.rpc('regenerate_invite_code', {
      ws_id: wsId,
    });
    if (error) throw new Error(error.message);
    setActiveWorkspace((prev) => ({ ...prev, invite_code: data }));
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === wsId ? { ...w, invite_code: data } : w))
    );
    void refreshAuditLogs();
  };

  const handleUpdateMemberRole = async (memberId: string, role: MemberRole) => {
    const { error } = await supabase
      .from('workspace_members')
      .update({ role })
      .eq('id', memberId);
    if (error) throw new Error(error.message);
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role } : m))
    );
    void refreshAuditLogs();
  };

  const handleRemoveMember = async (memberId: string) => {
    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('id', memberId);
    if (error) throw new Error(error.message);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    void refreshAuditLogs();
  };

  const handleRenameWorkspace = async (wsId: string, name: string) => {
    const { error } = await supabase
      .from('workspaces')
      .update({ name })
      .eq('id', wsId);
    if (error) throw new Error(error.message);
    setActiveWorkspace((prev) => ({ ...prev, name }));
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === wsId ? { ...w, name } : w))
    );
    void refreshAuditLogs();
  };

  const handleCloneTemplate = async (targetWsId?: string) => {
    const fallbackTarget =
      targetWsId ||
      workspaces.find((w) => w.kind === 'personal')?.id ||
      workspaces.find((w) => w.kind !== 'template')?.id;

    if (!fallbackTarget) {
      showToast('Create a Personal or Team workspace first.');
      setActiveTab('team');
      return;
    }

    const { error } = await supabase.rpc('clone_template_to_workspace', {
      target_ws_id: fallbackTarget,
    });
    if (error) {
      showToast(error.message);
      return;
    }
    showToast('Template cloned into your workspace.');
    router.push(`/?ws=${encodeURIComponent(fallbackTarget)}`);
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--fg)]">
      <TopNav
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={handleSelectWorkspace}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'team') void refreshMembers();
          if (tab === 'audit') void refreshAuditLogs();
        }}
        userEmail={currentUserEmail}
        userName={currentUserName}
        userAvatarUrl={currentUserAvatarUrl}
        hasApiKey={aiSettings.hasApiKey}
        onOpenAISettings={() => setShowAISettings(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 min-w-0">
        {activeTab === 'papers' && (
          <PapersView
            workspace={activeWorkspace}
            papers={papers}
            checklist={checklist}
            canEdit={canEdit}
            isSignedIn={Boolean(currentUserId)}
            datasetFilter={datasetFilter}
            onDatasetFilterChange={setDatasetFilter}
            onSelectPaper={(p) => setSelectedPaper(p)}
            onQuickStatusChange={handleQuickStatusChange}
            onAddPaper={() => {
              void refreshMembers();
              setEditingPaper(null);
              setShowPaperForm(true);
            }}
            onOpenImport={() => setShowImport(true)}
            onComparePapers={(sel) => setComparePapers(sel)}
            onCloneTemplate={() => handleCloneTemplate()}
          />
        )}

        {activeTab === 'datasets' && (
          <DatasetsView
            datasets={datasets}
            papers={papers}
            canEdit={canEdit}
            onAddDataset={handleAddDataset}
            onDeleteDataset={handleDeleteDataset}
            onFilterPapersByDataset={(dsName) => {
              setDatasetFilter(dsName);
              setActiveTab('papers');
            }}
          />
        )}

        {activeTab === 'checklist' && (
          <ChecklistView
            items={checklist}
            canEdit={canEdit}
            onAddItem={handleAddChecklistItem}
            onDeleteItem={handleDeleteChecklistItem}
          />
        )}

        {activeTab === 'audit' && (
          <AuditLogView
            workspace={activeWorkspace}
            logs={auditLogs}
            isSignedIn={Boolean(currentUserId)}
            canDeleteLogs={canDeleteAuditLogs}
            onRefresh={refreshAuditLogs}
            onDeleteLog={handleDeleteAuditLog}
            onClearAllLogs={handleClearAllAuditLogs}
          />
        )}

        {activeTab === 'team' && (
          <TeamSettingsView
            activeWorkspace={activeWorkspace}
            workspaces={workspaces}
            members={members}
            currentUserId={currentUserId}
            onCreateWorkspace={handleCreateWorkspace}
            onJoinTeam={handleJoinTeam}
            onRegenerateInvite={handleRegenerateInvite}
            onUpdateMemberRole={handleUpdateMemberRole}
            onRemoveMember={handleRemoveMember}
            onRenameWorkspace={handleRenameWorkspace}
            onCloneTemplate={(wsId) => handleCloneTemplate(wsId)}
          />
        )}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]/60">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
          <span className="font-mono">
            Paper Tracker · {activeWorkspace.name}
          </span>
          <div className="flex items-center gap-4">
            <Link
              href="/api-guide"
              className="font-mono underline hover:text-[var(--fg)]"
            >
              API Key Guide
            </Link>
            <span className="hidden sm:inline font-mono">
              Press <kbd className="rounded border border-[var(--border)] px-1">/</kbd> to search · <kbd className="rounded border border-[var(--border)] px-1">Esc</kbd> to close panels
            </span>
          </div>
        </div>
      </footer>

      {selectedPaper && (
        <PaperDrawer
          paper={selectedPaper}
          workspaceId={activeWorkspace.id}
          workspaceKind={activeWorkspace.kind}
          isSignedIn={Boolean(currentUserId)}
          checklist={checklist}
          canEdit={canEdit}
          aiSettings={aiSettings}
          onOpenAISettings={() => setShowAISettings(true)}
          onToggleChecklist={handleToggleChecklist}
          onQuickStatusChange={handleQuickStatusChange}
          onEdit={(p) => {
            void refreshMembers();
            setEditingPaper(p);
            setShowPaperForm(true);
          }}
          onDelete={handleDeletePaper}
          onClose={() => setSelectedPaper(null)}
        />
      )}

      {showPaperForm && (
        <PaperFormModal
          initialPaper={editingPaper}
          datasets={datasets}
          checklist={checklist}
          members={members}
          defaultPersonName={currentUserName}
          onSave={handleSavePaper}
          onClose={() => {
            setShowPaperForm(false);
            setEditingPaper(null);
          }}
        />
      )}

      {showImport && (
        <ImportModal
          onImport={handleImportPapers}
          onClose={() => setShowImport(false)}
        />
      )}

      {comparePapers && (
        <CompareModal
          papers={comparePapers}
          checklist={checklist}
          onClose={() => setComparePapers(null)}
        />
      )}

      {showAISettings && (
        <AISettingsModal
          initialSettings={aiSettings}
          isSignedIn={Boolean(currentUserId)}
          onSaved={(next) => {
            setAiSettings(next);
            showToast(
              next.hasApiKey
                ? 'Personal AI API key saved in your account.'
                : 'AI API key cleared.'
            );
          }}
          onClose={() => setShowAISettings(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded border border-[var(--border)] bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3.5 py-2 text-xs font-medium shadow-md">
          {toast}
        </div>
      )}
    </div>
  );
}
