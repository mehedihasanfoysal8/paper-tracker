'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Copy, Plus, RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { MemberRole, Workspace, WorkspaceMember } from '@/lib/types';

interface TeamSettingsViewProps {
  activeWorkspace: Workspace;
  workspaces: Workspace[];
  members: WorkspaceMember[];
  currentUserId: string | null;
  onCreateWorkspace: (name: string, kind: 'personal' | 'team') => Promise<void>;
  onJoinTeam: (code: string) => Promise<void>;
  onRegenerateInvite: (wsId: string) => Promise<void>;
  onUpdateMemberRole: (memberId: string, role: MemberRole) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onRenameWorkspace: (wsId: string, name: string) => Promise<void>;
  onCloneTemplate: (targetWsId: string) => Promise<void>;
}

export function TeamSettingsView({
  activeWorkspace,
  workspaces,
  members,
  currentUserId,
  onCreateWorkspace,
  onJoinTeam,
  onRegenerateInvite,
  onUpdateMemberRole,
  onRemoveMember,
  onRenameWorkspace,
  onCloneTemplate,
}: TeamSettingsViewProps) {
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<'team' | 'personal'>('team');
  const [joinCode, setJoinCode] = useState('');
  const [renameText, setRenameText] = useState(activeWorkspace.name);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const myMembership = members.find((m) => m.user_id === currentUserId);
  const isOwner = myMembership?.role === 'owner';

  if (!currentUserId) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-6 max-w-xl">
        <h1 className="text-base font-semibold">Personal & Team Workspaces</h1>
        <p className="mt-2 text-xs text-[var(--fg-muted)] leading-relaxed">
          Sign in to automatically get your own{' '}
          <strong className="text-[var(--fg)]">Personal Workspace</strong>,
          create <strong className="text-[var(--fg)]">Team Workspaces</strong>{' '}
          with invite codes, or join an existing research team.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex items-center rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 text-xs font-medium hover:opacity-90"
        >
          Sign in or Create Account
        </Link>
      </div>
    );
  }

  const runAction = async (fn: () => Promise<void>, successMsg?: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
      if (successMsg) setMessage(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-base font-semibold">Workspaces & Team</h1>
        <p className="text-xs text-[var(--fg-muted)]">
          Use a personal workspace solo, or collaborate in shared team
          workspaces using invite codes.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <h2 className="text-sm font-semibold">Create New Workspace</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newName.trim()) return;
              runAction(async () => {
                await onCreateWorkspace(newName.trim(), newKind);
                setNewName('');
              }, 'Workspace created.');
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs text-[var(--fg-muted)] mb-1">
                Workspace Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. XAI Lung Cancer Group"
                className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm focus:outline-none focus:border-neutral-500"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--fg-muted)] mb-1">
                Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['team', 'personal'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setNewKind(k)}
                    className={`rounded border px-3 py-2 text-xs font-medium capitalize cursor-pointer ${
                      newKind === k
                        ? 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg-muted)]'
                        : 'border-[var(--border)] text-[var(--fg-muted)]'
                    }`}
                  >
                    {k === 'team' ? 'Team (Invite Code)' : 'Personal (Solo)'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || !newName.trim()}
              className="inline-flex items-center gap-1.5 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Workspace</span>
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <h2 className="text-sm font-semibold">Join a Team Workspace</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Enter an 8-character team invite code shared by a teammate.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!joinCode.trim()) return;
              runAction(async () => {
                await onJoinTeam(joinCode.trim());
                setJoinCode('');
              }, 'Joined team workspace.');
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              required
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="INVITE CODE (e.g. A1B2C3D4)"
              className="flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm font-mono uppercase focus:outline-none focus:border-neutral-500"
            />
            <button
              type="submit"
              disabled={busy || !joinCode.trim()}
              className="inline-flex items-center gap-1.5 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Join</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[var(--border)] text-xs text-[var(--fg-muted)]">
            Your workspaces ({workspaces.filter((w) => w.kind !== 'template').length}):{' '}
            {workspaces
              .filter((w) => w.kind !== 'template')
              .map((w) => w.name)
              .join(', ') || 'None'}
          </div>
        </section>
      </div>

      {activeWorkspace.kind !== 'template' && (
        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">
                Current Workspace: {activeWorkspace.name}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] capitalize">
                Type: {activeWorkspace.kind}
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  () => onCloneTemplate(activeWorkspace.id),
                  'Template sample paper and dataset imported into this workspace.'
                )
              }
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer disabled:opacity-50"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Import Sample Paper from Template</span>
            </button>
          </div>

          {isOwner && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!renameText.trim()) return;
                runAction(
                  () => onRenameWorkspace(activeWorkspace.id, renameText.trim()),
                  'Workspace renamed.'
                );
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={renameText}
                onChange={(e) => setRenameText(e.target.value)}
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs w-full sm:w-64"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                Rename
              </button>
            </form>
          )}

          {activeWorkspace.kind === 'team' && (
            <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-[var(--fg-muted)] mr-2">
                  Team Invite Code:
                </span>
                <code className="font-mono font-semibold text-sm">
                  {activeWorkspace.invite_code ?? '—'}
                </code>
              </div>
              <div className="flex items-center gap-2">
                {activeWorkspace.invite_code && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        activeWorkspace.invite_code ?? ''
                      );
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs hover:bg-[var(--bg-muted)] cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                )}
                {isOwner && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => onRegenerateInvite(activeWorkspace.id),
                        'Invite code rotated.'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs hover:bg-[var(--bg-muted)] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Rotate</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)] mb-2">
              Members ({members.length})
            </h3>
            <div className="rounded border border-[var(--border)] divide-y divide-[var(--border)]">
              {members.map((m) => {
                const isSelf = m.user_id === currentUserId;
                return (
                  <div
                    key={m.id}
                    className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-medium">
                        {m.member_name || 'Researcher'}
                      </span>
                      {isSelf && (
                        <span className="ml-1.5 text-[var(--fg-muted)]">
                          (you)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {isOwner && !isSelf ? (
                        <select
                          value={m.role}
                          onChange={(e) =>
                            runAction(() =>
                              onUpdateMemberRole(
                                m.id,
                                e.target.value as MemberRole
                              )
                            )
                          }
                          className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                        >
                          <option value="owner">owner</option>
                          <option value="editor">editor</option>
                          <option value="viewer">viewer</option>
                        </select>
                      ) : (
                        <span className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[11px]">
                          {m.role}
                        </span>
                      )}
                      {isOwner && !isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(() => onRemoveMember(m.id))
                          }
                          className="p-1 text-red-600 dark:text-red-400 hover:bg-[var(--bg-muted)] rounded cursor-pointer"
                          title="Remove member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
