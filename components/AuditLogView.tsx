'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, RefreshCw, Search, Trash2 } from 'lucide-react';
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
  canDeleteLogs: boolean;
  onRefresh: () => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
  onClearAllLogs: () => Promise<void>;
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

function escapeCsv(val: string | null | undefined): string {
  const s = val ?? '';
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function AuditLogView({
  workspace,
  logs,
  isSignedIn,
  canDeleteLogs,
  onRefresh,
  onDeleteLog,
  onClearAllLogs,
}: AuditLogViewProps) {
  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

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
      <div className="pt-card rounded-xl p-6 max-w-xl space-y-3">
        <h1 className="text-base font-semibold">Workspace Audit Log</h1>
        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
          Audit logs track who added, updated, or removed papers, datasets,
          custom checklist items, and team members inside your Personal or Team
          workspaces.
        </p>
        {!isSignedIn && (
          <Link
            href="/login"
            className="inline-flex items-center rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 text-xs font-medium hover:opacity-90"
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

  const handleExportCsv = () => {
    const headers = [
      'Time',
      'User',
      'Email',
      'Action',
      'Type',
      'Item',
      'Details',
    ];
    const lines = [
      headers.map(escapeCsv).join(','),
      ...filtered.map((l) =>
        [
          l.created_at,
          l.actor_name,
          l.actor_email,
          ACTION_LABELS[l.action] ?? l.action,
          ENTITY_LABELS[l.entity_type] ?? l.entity_type,
          l.entity_title,
          l.details,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.name.toLowerCase().replace(/\s+/g, '-')}-audit-log.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteOne = async (logId: string) => {
    setBusyId(logId);
    try {
      await onDeleteLog(logId);
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    if (
      !window.confirm(
        `Delete all ${logs.length} audit log entries in "${workspace.name}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setBusyId('all');
    try {
      await onClearAllLogs();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-semibold">Audit Log</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Showing {filtered.length} of {logs.length} recorded event
            {logs.length === 1 ? '' : 's'} in {workspace.name}
            {workspace.kind === 'team' && !canDeleteLogs
              ? ' · Only the team creator can delete logs'
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
              title="Save / Export audit logs as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          {canDeleteLogs && logs.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              disabled={busyId === 'all'}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-300 dark:border-red-900 bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{busyId === 'all' ? 'Clearing...' : 'Clear All'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name, item title, or details..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
          />
        </div>

        <select
          aria-label="Filter by user"
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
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
          className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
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
          className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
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
      <div className="hidden md:block pt-card rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
              <th className="p-3 font-medium w-44">Time</th>
              <th className="p-3 font-medium min-w-[150px]">User</th>
              <th className="p-3 font-medium w-28">Action</th>
              <th className="p-3 font-medium w-24">Type</th>
              <th className="p-3 font-medium min-w-[200px]">Item</th>
              <th className="p-3 font-medium min-w-[220px]">Details</th>
              {canDeleteLogs && (
                <th className="p-3 font-medium w-14 text-right">Delete</th>
              )}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={canDeleteLogs ? 7 : 6}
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
                  className="border-b last:border-b-0 border-[var(--border)] hover:bg-[var(--bg-subtle)]/70"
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
                    <span className="inline-block rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium">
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
                  {canDeleteLogs && (
                    <td className="p-3 align-top text-right">
                      <button
                        type="button"
                        disabled={busyId === log.id}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete this audit log entry ("${log.entity_title || log.action}")?`
                            )
                          ) {
                            void handleDeleteOne(log.id);
                          }
                        }}
                        className="p-1 text-[var(--fg-muted)] hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-[var(--bg-muted)] cursor-pointer disabled:opacity-40"
                        title="Delete audit log entry"
                        aria-label="Delete audit log entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-2.5">
        {filtered.length === 0 ? (
          <div className="pt-card rounded-xl p-6 text-center text-xs text-[var(--fg-muted)]">
            {logs.length === 0
              ? 'No activity recorded in this workspace yet.'
              : 'No audit events match your current filters.'}
          </div>
        ) : (
          filtered.map((log) => (
            <div key={log.id} className="pt-card rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md border border-[var(--border)] px-2 py-0.5 font-medium">
                    {ACTION_LABELS[log.action] ?? log.action}
                  </span>
                  <span className="text-[var(--fg-muted)]">
                    {ENTITY_LABELS[log.entity_type] ?? log.entity_type}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[var(--fg-muted)]">
                    {formatDateTime(log.created_at)}
                  </span>
                  {canDeleteLogs && (
                    <button
                      type="button"
                      disabled={busyId === log.id}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete this audit log entry ("${log.entity_title || log.action}")?`
                          )
                        ) {
                          void handleDeleteOne(log.id);
                        }
                      }}
                      className="p-1 text-[var(--fg-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer disabled:opacity-40"
                      title="Delete audit log entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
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
