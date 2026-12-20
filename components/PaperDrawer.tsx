'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Maximize2,
  Minimize2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { exportPapersToMarkdown } from '@/lib/csv';
import {
  AISettingsSummary,
  ChecklistItem,
  Paper,
  Q_FIELDS,
  READING_STATUS_OPTIONS,
  ReadingStatus,
  WorkspaceKind,
  getCustomReadingQuestions,
} from '@/lib/types';
import { WorkspaceAIPanel } from './WorkspaceAIPanel';

interface PaperDrawerProps {
  paper: Paper;
  workspaceId: string;
  workspaceKind: WorkspaceKind;
  isSignedIn: boolean;
  checklist: ChecklistItem[];
  canEdit: boolean;
  aiSettings: AISettingsSummary;
  onOpenAISettings: () => void;
  onToggleChecklist: (paper: Paper, itemId: string) => void;
  onQuickStatusChange?: (paperId: string, status: ReadingStatus) => void;
  onEdit: (paper: Paper) => void;
  onDelete: (paperId: string) => void;
  onClose: () => void;
}

const DEFAULT_WIDTH = 672;
const MIN_WIDTH = 380;
const WIDTH_STORAGE_KEY = 'pt-drawer-width';
const WIDTH_EVENT = 'pt-drawer-width-change';

function subscribeWidth(cb: () => void) {
  window.addEventListener(WIDTH_EVENT, cb);
  return () => window.removeEventListener(WIDTH_EVENT, cb);
}

function getWidthSnapshot(): number {
  try {
    const raw = localStorage.getItem(WIDTH_STORAGE_KEY);
    const num = raw ? Number(raw) : NaN;
    if (Number.isFinite(num) && num >= MIN_WIDTH) return num;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_WIDTH;
}

function getWidthServerSnapshot(): number {
  return DEFAULT_WIDTH;
}

export function PaperDrawer({
  paper,
  workspaceId,
  workspaceKind,
  isSignedIn,
  checklist,
  canEdit,
  aiSettings,
  onOpenAISettings,
  onToggleChecklist,
  onQuickStatusChange,
  onEdit,
  onDelete,
  onClose,
}: PaperDrawerProps) {
  const [tab, setTab] = useState<'summary' | 'checklist' | 'ai'>('summary');
  const [isDragging, setIsDragging] = useState(false);
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const storedWidth = useSyncExternalStore(
    subscribeWidth,
    getWidthSnapshot,
    getWidthServerSnapshot
  );

  const drawerWidth = liveWidth ?? storedWidth;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const writingItems = checklist.filter(
    (c) => c.section === 'writing_considerations'
  );
  const customQuestions = getCustomReadingQuestions(checklist);
  const checkedSet = new Set(paper.checklist_checked ?? []);

  const persistWidth = (w: number) => {
    try {
      localStorage.setItem(WIDTH_STORAGE_KEY, String(Math.round(w)));
      window.dispatchEvent(new Event(WIDTH_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';

    let latest = drawerWidth;

    const onMove = (ev: PointerEvent) => {
      const maxAllowed = Math.max(MIN_WIDTH, window.innerWidth - 24);
      const next = Math.min(
        maxAllowed,
        Math.max(MIN_WIDTH, window.innerWidth - ev.clientX)
      );
      latest = next;
      setLiveWidth(next);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      setIsDragging(false);
      setLiveWidth(null);
      persistWidth(latest);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const toggleMaximize = () => {
    const isWide = drawerWidth > 900;
    const next = isWide
      ? DEFAULT_WIDTH
      : Math.min(1150, Math.max(DEFAULT_WIDTH, window.innerWidth - 64));
    persistWidth(next);
  };

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isDragging) {
          onClose();
        }
      }}
      className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[2px]"
    >
      <div
        style={{ width: `min(100vw, ${drawerWidth}px)` }}
        className={`relative h-[100dvh] bg-[var(--bg)] border-l border-[var(--border)] flex flex-col shadow-xl ${
          isDragging ? '' : 'transition-[width] duration-150'
        }`}
      >
        {/* Left-edge drag resize handle (desktop/tablet) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Drag to resize paper details drawer"
          title="Drag left or right to resize"
          onPointerDown={handleResizeStart}
          onDoubleClick={() => persistWidth(DEFAULT_WIDTH)}
          className="hidden sm:flex absolute left-0 top-0 bottom-0 w-2.5 -translate-x-1/2 items-center justify-center cursor-ew-resize group z-10"
        >
          <span
            className={`w-1 h-12 rounded-full transition-colors ${
              isDragging
                ? 'bg-neutral-900 dark:bg-neutral-100'
                : 'bg-neutral-300 dark:bg-neutral-700 group-hover:bg-neutral-500'
            }`}
          />
        </div>

        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[var(--fg-muted)] mb-1.5">
              {canEdit && onQuickStatusChange ? (
                <select
                  aria-label="Reading status"
                  value={paper.reading_status}
                  onChange={(e) =>
                    onQuickStatusChange(
                      paper.id,
                      e.target.value as ReadingStatus
                    )
                  }
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-0.5 font-medium text-[var(--fg)] focus:outline-none cursor-pointer"
                >
                  {READING_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="rounded-md border border-[var(--border)] px-2 py-0.5 font-medium text-[var(--fg)]">
                  {paper.reading_status}
                </span>
              )}
              <span className="rounded-md border border-[var(--border)] px-2 py-0.5">
                {paper.pdf_status}
              </span>
              {paper.assigned_person && (
                <span className="truncate">
                  Assigned: {paper.assigned_person}
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-base font-semibold leading-snug break-words">
              {paper.title}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                const md = exportPapersToMarkdown(paper.title, [paper], checklist);
                navigator.clipboard.writeText(md);
                setCopiedMd(true);
                setTimeout(() => setCopiedMd(false), 1500);
              }}
              className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-muted)] cursor-pointer"
              title="Copy paper summary as Markdown"
            >
              {copiedMd ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {copiedMd ? 'Copied' : 'MD'}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleMaximize}
              className="hidden sm:inline-flex items-center justify-center rounded border border-[var(--border)] p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-muted)] cursor-pointer"
              title={
                drawerWidth > 900 ? 'Reset drawer width' : 'Expand drawer width'
              }
              aria-label="Toggle drawer width"
            >
              {drawerWidth > 900 ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(paper)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete "${paper.title}"? This cannot be undone.`
                      )
                    ) {
                      onDelete(paper.id);
                    }
                  }}
                  className="inline-flex items-center justify-center rounded border border-[var(--border)] p-1.5 text-red-600 dark:text-red-400 hover:bg-[var(--bg-muted)] cursor-pointer"
                  title="Delete paper"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 border-b border-[var(--border)] flex items-center gap-4 text-xs font-medium overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setTab('summary')}
            className={`py-2.5 border-b-2 cursor-pointer ${
              tab === 'summary'
                ? 'border-neutral-900 dark:border-neutral-100 text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)]'
            }`}
          >
            Summary & Questions
          </button>
          <button
            type="button"
            onClick={() => setTab('checklist')}
            className={`py-2.5 border-b-2 cursor-pointer ${
              tab === 'checklist'
                ? 'border-neutral-900 dark:border-neutral-100 text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)]'
            }`}
          >
            Writing Checklist ({checkedSet.size}/{writingItems.length})
          </button>
          {workspaceKind !== 'template' && (
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`inline-flex items-center gap-1 py-2.5 border-b-2 cursor-pointer ${
                tab === 'ai'
                  ? 'border-neutral-900 dark:border-neutral-100 text-[var(--fg)]'
                  : 'border-transparent text-[var(--fg-muted)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          )}
        </div>

        <div
          className={`flex-1 min-h-0 p-4 sm:p-5 ${
            tab === 'ai' ? 'flex flex-col' : 'overflow-y-auto space-y-5'
          }`}
        >
          {tab === 'summary' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                <div className="min-w-0">
                  <span className="text-[var(--fg-muted)] block mb-0.5">
                    Paper Link
                  </span>
                  {paper.paper_link ? (
                    <a
                      href={paper.paper_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline break-all hover:opacity-80"
                    >
                      <span>{paper.paper_link}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[var(--fg-muted)] block mb-0.5">
                    Used Dataset
                  </span>
                  <span className="break-words">
                    {paper.used_dataset || '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[var(--fg-muted)] block mb-0.5">
                    Repository of Summary
                  </span>
                  {paper.summary_repo &&
                  /^https?:\/\//i.test(paper.summary_repo) ? (
                    <a
                      href={paper.summary_repo}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline break-all"
                    >
                      <span>{paper.summary_repo}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="break-words">
                      {paper.summary_repo || '—'}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[var(--fg-muted)] block mb-0.5">
                    Remarks / Comments
                  </span>
                  <span className="break-words">{paper.remarks || '—'}</span>
                </div>
                {(paper.created_by_name || paper.updated_by_name) && (
                  <div className="sm:col-span-2 pt-2 border-t border-[var(--border)] flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--fg-muted)]">
                    {paper.created_by_name && (
                      <span>
                        Added by{' '}
                        <strong className="text-[var(--fg)] font-medium">
                          {paper.created_by_name}
                        </strong>
                      </span>
                    )}
                    {paper.updated_by_name && (
                      <span>
                        Last updated by{' '}
                        <strong className="text-[var(--fg)] font-medium">
                          {paper.updated_by_name}
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded border border-[var(--border)] p-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)] mb-1.5">
                  Lackings of the Paper / Research Gap
                </h3>
                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                  {paper.research_gap || 'No research gap noted yet.'}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  Structured Reading Answers (Q1–Q9)
                </h3>
                {Q_FIELDS.map(({ key, code, label, prompt }) => {
                  const value = paper[key];
                  return (
                    <div
                      key={key}
                      className="rounded border border-[var(--border)] p-3.5"
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold font-mono">
                          {code} · {label}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)] mb-2">
                        {prompt}
                      </p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {value || (
                          <span className="text-[var(--fg-muted)] italic">
                            Not answered yet
                          </span>
                        )}
                      </p>
                    </div>
                  );
                })}
                {customQuestions.map((cq) => {
                  const value = paper.custom_answers?.[cq.id];
                  return (
                    <div
                      key={cq.id}
                      className="rounded border border-[var(--border)] p-3.5"
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold font-mono">
                          {cq.code ? `${cq.code} · ` : ''}
                          {cq.title}
                        </span>
                      </div>
                      {cq.description && (
                        <p className="text-[11px] text-[var(--fg-muted)] mb-2">
                          {cq.description}
                        </p>
                      )}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {value || (
                          <span className="text-[var(--fg-muted)] italic">
                            Not answered yet
                          </span>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'checklist' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[var(--fg-muted)] mb-3">
                Track whether your summary for this paper covers every item from
                the workspace checklist.
              </p>
              {writingItems.map((item) => {
                const isChecked = checkedSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => onToggleChecklist(paper, item.id)}
                    className={`w-full text-left flex items-start gap-3 rounded border border-[var(--border)] p-3 transition-colors ${
                      canEdit
                        ? 'hover:bg-[var(--bg-subtle)] cursor-pointer'
                        : 'opacity-80 cursor-default'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isChecked
                          ? 'bg-neutral-900 dark:bg-neutral-100 border-neutral-900 dark:border-neutral-100 text-white dark:text-neutral-900'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        {item.code ? `${item.code}. ` : ''}
                        {item.title}
                      </div>
                      {item.description && (
                        <div className="text-xs text-[var(--fg-muted)] mt-0.5">
                          {item.description}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'ai' && workspaceKind !== 'template' && (
            <div className="h-full flex flex-col min-h-0 gap-2">
              <div className="flex justify-end shrink-0">
                <Link
                  href={`/ask?ws=${encodeURIComponent(
                    workspaceId
                  )}&paper=${encodeURIComponent(paper.id)}`}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] underline"
                >
                  <span>Open Full Page</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <div className="flex-1 min-h-0">
                <WorkspaceAIPanel
                  inline
                  workspaceId={workspaceId}
                  workspaceKind={workspaceKind}
                  paperId={paper.id}
                  paperCount={1}
                  scopeTitle={paper.title}
                  isSignedIn={isSignedIn}
                  aiSettings={aiSettings}
                  onOpenSettings={onOpenAISettings}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
