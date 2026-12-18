'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  Copy,
  Download,
  ExternalLink,
  LayoutGrid,
  List,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { exportPapersToCsv, exportPapersToMarkdown } from '@/lib/csv';
import {
  ChecklistItem,
  Paper,
  Q_FIELDS,
  READING_STATUS_OPTIONS,
  ReadingStatus,
  Workspace,
  getCustomReadingQuestions,
} from '@/lib/types';

interface PapersViewProps {
  workspace: Workspace;
  papers: Paper[];
  checklist: ChecklistItem[];
  canEdit: boolean;
  isSignedIn: boolean;
  datasetFilter: string;
  onDatasetFilterChange: (value: string) => void;
  onSelectPaper: (paper: Paper) => void;
  onQuickStatusChange: (paperId: string, status: ReadingStatus) => void;
  onAddPaper: () => void;
  onOpenImport: () => void;
  onComparePapers: (selected: Paper[]) => void;
  onCloneTemplate: () => Promise<void>;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function countAnsweredQs(
  paper: Paper,
  customQuestions: ChecklistItem[]
): { answered: number; total: number } {
  const base = Q_FIELDS.reduce(
    (acc, { key }) => (paper[key]?.trim() ? acc + 1 : acc),
    0
  );
  const custom = customQuestions.reduce(
    (acc, cq) => (paper.custom_answers?.[cq.id]?.trim() ? acc + 1 : acc),
    0
  );
  return {
    answered: base + custom,
    total: Q_FIELDS.length + customQuestions.length,
  };
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Reviewed':
      return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
    case 'Reading':
      return 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400';
    default:
      return 'border-zinc-500/20 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300';
  }
}

export function PapersView({
  workspace,
  papers,
  checklist,
  canEdit,
  isSignedIn,
  datasetFilter,
  onDatasetFilterChange,
  onSelectPaper,
  onQuickStatusChange,
  onAddPaper,
  onOpenImport,
  onComparePapers,
  onCloneTemplate,
}: PapersViewProps) {
  const [search, setSearch] = useState('');
  const [personFilter, setPersonFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cloning, setCloning] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const customQuestions = useMemo(
    () => getCustomReadingQuestions(checklist),
    [checklist]
  );

  const uniquePeople = useMemo(
    () =>
      Array.from(
        new Set(papers.map((p) => p.assigned_person).filter(Boolean))
      ).sort(),
    [papers]
  );

  const uniqueDatasets = useMemo(
    () =>
      Array.from(
        new Set(papers.map((p) => p.used_dataset ?? '').filter(Boolean))
      ).sort(),
    [papers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((p) => {
      if (personFilter && p.assigned_person !== personFilter) return false;
      if (statusFilter && p.reading_status !== statusFilter) return false;
      if (
        datasetFilter &&
        (p.used_dataset ?? '').toLowerCase() !== datasetFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.assigned_person.toLowerCase().includes(q) ||
        (p.research_gap ?? '').toLowerCase().includes(q) ||
        (p.used_dataset ?? '').toLowerCase().includes(q) ||
        (p.remarks ?? '').toLowerCase().includes(q)
      );
    });
  }, [papers, search, personFilter, statusFilter, datasetFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const selectedPapers = papers.filter((p) => selectedIds.includes(p.id));
  const hasFilters = Boolean(
    search.trim() || personFilter || statusFilter || datasetFilter
  );

  const reviewedCount = papers.filter(
    (p) => p.reading_status === 'Reviewed'
  ).length;
  const readingCount = papers.filter(
    (p) => p.reading_status === 'Reading'
  ).length;
  const totalNotesStats = papers.reduce(
    (acc, p) => {
      const s = countAnsweredQs(p, customQuestions);
      return { answered: acc.answered + s.answered, total: acc.total + s.total };
    },
    { answered: 0, total: 0 }
  );
  const completionPct =
    totalNotesStats.total > 0
      ? Math.round((totalNotesStats.answered / totalNotesStats.total) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {workspace.kind === 'template' && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <div className="text-[var(--fg-muted)] leading-relaxed">
            <strong className="text-[var(--fg)] font-semibold">
              Open Literature Review Template:
            </strong>{' '}
            {isSignedIn
              ? 'Read-only showcase. Clone this starter data into your Personal or Team workspace to edit.'
              : 'Publicly viewable without an account. Sign in to create your own Personal or Team workspace.'}
          </div>
          {isSignedIn && (
            <button
              type="button"
              disabled={cloning}
              onClick={async () => {
                setCloning(true);
                try {
                  await onCloneTemplate();
                } finally {
                  setCloning(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 font-medium hover:bg-[var(--bg-muted)] cursor-pointer disabled:opacity-50"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{cloning ? 'Cloning...' : 'Clone to My Workspace'}</span>
            </button>
          )}
        </div>
      )}

      {/* Compact editorial stats strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)] font-mono">
            Total Papers
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold font-heading tabular-nums">
              {papers.length}
            </span>
            <span className="text-[11px] text-[var(--fg-muted)]">
              {uniquePeople.length} contributor
              {uniquePeople.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)] font-mono">
            Reviewed
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold font-heading tabular-nums text-emerald-700 dark:text-emerald-400">
              {reviewedCount}
            </span>
            <span className="text-[11px] text-[var(--fg-muted)] tabular-nums">
              {papers.length > 0
                ? `${Math.round((reviewedCount / papers.length) * 100)}%`
                : '0%'}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)] font-mono">
            In Reading
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold font-heading tabular-nums text-amber-700 dark:text-amber-400">
              {readingCount}
            </span>
            <span className="text-[11px] text-[var(--fg-muted)] tabular-nums">
              {papers.length - reviewedCount - readingCount} queued
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)] font-mono">
            Notes Coverage
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-xl font-semibold font-heading tabular-nums">
              {completionPct}%
            </span>
            <span className="flex-1 max-w-[80px] h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
              <span
                className="block h-full bg-neutral-900 dark:bg-neutral-100"
                style={{ width: `${completionPct}%` }}
              />
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-semibold">Paper Tracker</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Showing {filtered.length} of {papers.length} paper
            {papers.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="hidden md:inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--bg)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs cursor-pointer transition-colors ${
                viewMode === 'table'
                  ? 'bg-[var(--bg-muted)] font-medium text-[var(--fg)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
              title="Table view"
            >
              <List className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs cursor-pointer transition-colors ${
                viewMode === 'cards'
                  ? 'bg-[var(--bg-muted)] font-medium text-[var(--fg)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
              title="Card grid view"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
          </div>

          {selectedPapers.length >= 2 && (
            <button
              type="button"
              onClick={() => onComparePapers(selectedPapers)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Compare ({selectedPapers.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              downloadFile(
                `${workspace.name.toLowerCase().replace(/\s+/g, '-')}-papers.csv`,
                exportPapersToCsv(filtered, checklist),
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                `${workspace.name.toLowerCase().replace(/\s+/g, '-')}-review.md`,
                exportPapersToMarkdown(workspace.name, filtered, checklist),
                'text/markdown;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Markdown</span>
          </button>

          {canEdit && (
            <>
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
              </button>

              <button
                type="button"
                onClick={onAddPaper}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer flex-1 sm:flex-initial"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Paper</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, gap, dataset..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] pl-8 pr-8 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
          />
          <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-1.5 py-0.2 text-[10px] font-mono text-[var(--fg-muted)]">
            /
          </kbd>
        </div>

        <select
          aria-label="Filter by assigned person"
          value={personFilter}
          onChange={(e) => setPersonFilter(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
        >
          <option value="">All Assignees</option>
          {uniquePeople.map((person) => (
            <option key={person} value={person}>
              {person}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by reading status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
        >
          <option value="">All Reading Statuses</option>
          {READING_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by dataset"
            value={datasetFilter}
            onChange={(e) => onDatasetFilterChange(e.target.value)}
            className="flex-1 min-w-0 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-500"
          >
            <option value="">All Datasets</option>
            {uniqueDatasets.map((ds) => (
              <option key={ds} value={ds}>
                {ds}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPersonFilter('');
                setStatusFilter('');
                onDatasetFilterChange('');
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-muted)] cursor-pointer shrink-0"
              title="Clear all filters"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop Table View */}
      {viewMode === 'table' && (
        <div className="hidden md:block rounded-lg border border-[var(--border)] overflow-x-auto bg-[var(--bg)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                <th className="p-3 w-8" title="Select up to 3 papers to compare">
                  Cmp
                </th>
                <th className="p-3 font-medium min-w-[240px]">Paper Title</th>
                <th className="p-3 font-medium min-w-[140px]">Assigned</th>
                <th className="p-3 font-medium w-28">Status</th>
                <th className="p-3 font-medium min-w-[140px]">PDF Access</th>
                <th className="p-3 font-medium min-w-[150px]">Used Dataset</th>
                <th className="p-3 font-medium min-w-[220px]">Research Gap</th>
                <th className="p-3 font-medium w-24 text-right">Notes</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="p-10 text-center text-[var(--fg-muted)]"
                  >
                    {papers.length === 0
                      ? 'No papers in this workspace yet. Add your first paper or import from CSV.'
                      : 'No papers match the current search or filters.'}
                  </td>
                </tr>
              ) : (
                filtered.map((paper) => {
                  const isSelected = selectedIds.includes(paper.id);
                  const qProgress = countAnsweredQs(paper, customQuestions);
                  return (
                    <tr
                      key={paper.id}
                      className="border-b last:border-b-0 border-[var(--border)] hover:bg-[var(--bg-subtle)]/70 transition-colors"
                    >
                      <td className="p-3.5 align-top">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(paper.id)}
                          aria-label={`Select ${paper.title} for comparison`}
                          className="cursor-pointer"
                        />
                      </td>
                      <td className="p-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectPaper(paper)}
                          className="font-heading text-left font-medium hover:underline cursor-pointer leading-snug"
                        >
                          {paper.title}
                        </button>
                        {paper.paper_link && (
                          <div className="mt-1">
                            <a
                              href={paper.paper_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] underline"
                            >
                              <span>Open paper</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 align-top text-[var(--fg-muted)]">
                        {paper.assigned_person || '—'}
                      </td>
                      <td className="p-3.5 align-top">
                        {canEdit ? (
                          <select
                            aria-label={`Status for ${paper.title}`}
                            value={paper.reading_status}
                            onChange={(e) =>
                              onQuickStatusChange(
                                paper.id,
                                e.target.value as ReadingStatus
                              )
                            }
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer focus:outline-none ${statusBadgeClass(
                              paper.reading_status
                            )}`}
                          >
                            {READING_STATUS_OPTIONS.map((opt) => (
                              <option
                                key={opt}
                                value={opt}
                                className="bg-[var(--bg)] text-[var(--fg)]"
                              >
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusBadgeClass(
                              paper.reading_status
                            )}`}
                          >
                            {paper.reading_status}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 align-top text-[var(--fg-muted)]">
                        {paper.pdf_status}
                      </td>
                      <td className="p-3.5 align-top text-[var(--fg-muted)]">
                        {paper.used_dataset || '—'}
                      </td>
                      <td className="p-3.5 align-top text-[var(--fg-muted)] max-w-[260px]">
                        <p className="line-clamp-2 leading-relaxed">
                          {paper.research_gap || '—'}
                        </p>
                      </td>
                      <td className="p-3.5 align-top text-right font-mono tabular-nums">
                        <button
                          type="button"
                          onClick={() => onSelectPaper(paper)}
                          className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-1 hover:bg-[var(--bg-muted)] cursor-pointer"
                          title="Open structured reading notes"
                        >
                          <span className="w-8 h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                            <span
                              className="block h-full bg-neutral-900 dark:bg-neutral-100"
                              style={{
                                width: `${
                                  qProgress.total > 0
                                    ? Math.round(
                                        (qProgress.answered / qProgress.total) *
                                          100
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </span>
                          <span>
                            {qProgress.answered}/{qProgress.total}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Editorial Cards View (also always active on mobile < md) */}
      <div
        className={`${
          viewMode === 'cards'
            ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
            : 'md:hidden space-y-3'
        }`}
      >
        {filtered.length === 0 ? (
          <div className="md:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-8 text-center text-xs text-[var(--fg-muted)]">
            {papers.length === 0
              ? 'No papers in this workspace yet. Add your first paper or import from CSV.'
              : 'No papers match the current search or filters.'}
          </div>
        ) : (
          filtered.map((paper) => {
            const isSelected = selectedIds.includes(paper.id);
            const qProgress = countAnsweredQs(paper, customQuestions);
            return (
              <div
                key={paper.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(paper.id)}
                        aria-label={`Select ${paper.title} for comparison`}
                        className="mt-1 shrink-0 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => onSelectPaper(paper)}
                        className="font-heading text-left text-sm font-medium leading-snug break-words min-w-0 hover:underline cursor-pointer"
                      >
                        {paper.title}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectPaper(paper)}
                      className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-mono tabular-nums hover:bg-[var(--bg-muted)] cursor-pointer"
                    >
                      {qProgress.answered}/{qProgress.total}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                    {canEdit ? (
                      <select
                        aria-label={`Status for ${paper.title}`}
                        value={paper.reading_status}
                        onChange={(e) =>
                          onQuickStatusChange(
                            paper.id,
                            e.target.value as ReadingStatus
                          )
                        }
                        className={`rounded-md border px-2 py-0.5 font-medium cursor-pointer focus:outline-none ${statusBadgeClass(
                          paper.reading_status
                        )}`}
                      >
                        {READING_STATUS_OPTIONS.map((opt) => (
                          <option
                            key={opt}
                            value={opt}
                            className="bg-[var(--bg)] text-[var(--fg)]"
                          >
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`rounded-md border px-2 py-0.5 font-medium ${statusBadgeClass(
                          paper.reading_status
                        )}`}
                      >
                        {paper.reading_status}
                      </span>
                    )}
                    <span className="rounded-md border border-[var(--border)] px-2 py-0.5">
                      {paper.pdf_status}
                    </span>
                    {paper.assigned_person && (
                      <span>· {paper.assigned_person}</span>
                    )}
                  </div>

                  {paper.used_dataset && (
                    <div className="text-xs text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)] font-medium">
                        Dataset:
                      </strong>{' '}
                      {paper.used_dataset}
                    </div>
                  )}

                  {paper.research_gap && (
                    <p className="text-xs text-[var(--fg-muted)] line-clamp-2 leading-relaxed">
                      <strong className="text-[var(--fg)] font-medium">
                        Gap:
                      </strong>{' '}
                      {paper.research_gap}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-[11px]">
                  {paper.paper_link ? (
                    <a
                      href={paper.paper_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--fg)] underline"
                    >
                      <span>Open paper</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[var(--fg-muted)]">No URL</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectPaper(paper)}
                    className="font-medium text-[var(--fg)] hover:underline cursor-pointer"
                  >
                    Read summary →
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
