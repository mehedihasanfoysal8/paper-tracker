'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Search } from 'lucide-react';
import {
  AuditAction,
  AuditEntityType,
  AuditLog,
  Workspace,
} from '@/lib/types';

interface AuditLogViewProps {
  workspace: Workspace;
  logs: AuditLog[];
  isSignedIn: boolean;
  onRefresh: () => Promise<void>;
}

const ACTION_LABELS: Record<AuditAction, string> = {
  created: 'Added',
  updated: 'Updated',
  deleted: 'Deleted',
  joined: 'Joined',
  left: 'Removed',
  role_changed: 'Role Changed',
};

const ENTITY_LABELS: Record<AuditEntityType, string> = {
  paper: 'Paper',
  dataset: 'Dataset',
  checklist: 'Checklist',
  member: 'Member',
  workspace: 'Workspace',
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AuditLogView({
  workspace,
  logs,
  isSignedIn,
  onRefresh,
}: AuditLogViewProps) {
  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const uniqueActors = useMemo(
    () =>
      Array.from(new Set(logs.map((l) => l.actor_name).filter(Boolean))).sort(),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (actorFilter && l.actor_name !== actorFilter) return false;
      if (entityFilter && l.entity_type !== entityFilter) return false;
      if (actionFilter && l.action !== actionFilter) return false;
      if (!q) return true;
      return (
        l.entity_title.toLowerCase().includes(q) ||
        l.actor_name.toLowerCase().includes(q) ||
        (l.actor_email ?? '').toLowerCase().includes(q) ||
        (l.details ?? '').toLowerCase().includes(q)
      );
    });
  }, [logs, search, actorFilter, entityFilter, actionFilter]);

  if (!isSignedIn || workspace.kind === 'template') {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-6 max-w-xl space-y-3">
        <h1 className="text-base font-semibold">Workspace Audit Log</h1>
        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
          Audit logs track who added, updated, or removed papers, datasets,
          custom checklist items, and team members inside your Personal or Team
          workspaces.
        </p>
        {!isSignedIn && (
          <Link
            href="/login"
            className="inline-flex items-center rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 text-xs font-medium hover:opacity-90"
          >
            Sign in to view workspace activity
          </Link>
        )}
      </div>
    );
  }

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Audit Log</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Showing {filtered.length} of {logs.length} recorded event
            {logs.length === 1 ? '' : 's'} in {workspace.name}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer disabled:opacity-50 w-full sm:w-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, item, details..."
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
          />
        </div>

        <select
          aria-label="Filter by user"
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
        >
          <option value="">All Users</option>
          {uniqueActors.map((actor) => (
            <option key={actor} value={actor}>
              {actor}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by item type"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
        >
          <option value="">All Item Types</option>
          {(Object.keys(ENTITY_LABELS) as AuditEntityType[]).map((et) => (
            <option key={et} value={et}>
              {ENTITY_LABELS[et]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by action"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
        >
          <option value="">All Actions</option>
          {(Object.keys(ACTION_LABELS) as AuditAction[]).map((ac) => (
            <option key={ac} value={ac}>
              {ACTION_LABELS[ac]}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border border-[var(--border)] overflow-x-auto bg-[var(--bg)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
              <th className="p-3 font-medium w-44">Time</th>
              <th className="p-3 font-medium min-w-[150px]">User</th>
              <th className="p-3 font-medium w-28">Action</th>
              <th className="p-3 font-medium w-24">Type</th>
              <th className="p-3 font-medium min-w-[200px]">Item</th>
              <th className="p-3 font-medium min-w-[220px]">Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="p-8 text-center text-[var(--fg-muted)]"
                >
                  {logs.length === 0
                    ? 'No activity recorded in this workspace yet. Add a paper, dataset, or checklist item to see logs here.'
                    : 'No audit events match your current filters.'}
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr
                  key={log.id}
                  className="border-b last:border-b-0 border-[var(--border)] hover:bg-[var(--bg-subtle)]"
                >
                  <td className="p-3 align-top text-[var(--fg-muted)] whitespace-nowrap font-mono text-[11px]">
                    {formatDateTime(log.created_at)}
                  </td>
                  <td className="p-3 align-top">
                    <div className="font-medium">{log.actor_name}</div>
                    {log.actor_email && (
                      <div className="text-[11px] text-[var(--fg-muted)]">
                        {log.actor_email}
                      </div>
                    )}
                  </td>
                  <td className="p-3 align-top">
                    <span className="inline-block rounded border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium">
                      {ACTION_LABELS[log.action] ?? log.action}
                    </span>
                  </td>
                  <td className="p-3 align-top text-[var(--fg-muted)]">
                    {ENTITY_LABELS[log.entity_type] ?? log.entity_type}
                  </td>
                  <td className="p-3 align-top font-medium break-words">
                    {log.entity_title || '—'}
                  </td>
                  <td className="p-3 align-top text-[var(--fg-muted)] break-words">
                    {log.details || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-[var(--border)] p-6 text-center text-xs text-[var(--fg-muted)]">
            {logs.length === 0
              ? 'No activity recorded in this workspace yet.'
              : 'No audit events match your current filters.'}
          </div>
        ) : (
          filtered.map((log) => (
            <div
              key={log.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[var(--border)] px-2 py-0.5 font-medium">
                    {ACTION_LABELS[log.action] ?? log.action}
                  </span>
                  <span className="text-[var(--fg-muted)]">
                    {ENTITY_LABELS[log.entity_type] ?? log.entity_type}
                  </span>
                </div>
                <span className="font-mono text-[var(--fg-muted)]">
                  {formatDateTime(log.created_at)}
                </span>
              </div>

              <div className="text-sm font-medium break-words">
                {log.entity_title || '—'}
              </div>

              <div className="text-xs text-[var(--fg-muted)]">
                By <strong className="text-[var(--fg)]">{log.actor_name}</strong>
                {log.actor_email ? ` (${log.actor_email})` : ''}
              </div>

              {log.details && (
                <div className="text-xs text-[var(--fg-muted)] break-words">
                  {log.details}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
