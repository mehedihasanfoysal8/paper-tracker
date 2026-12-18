'use client';

import { useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Dataset, Paper } from '@/lib/types';

interface DatasetsViewProps {
  datasets: Dataset[];
  papers: Paper[];
  canEdit: boolean;
  onAddDataset: (payload: {
    name: string;
    link: string;
    remarks: string;
  }) => Promise<void>;
  onDeleteDataset: (datasetId: string) => Promise<void>;
  onFilterPapersByDataset: (datasetName: string) => void;
}

export function DatasetsView({
  datasets,
  papers,
  canEdit,
  onAddDataset,
  onDeleteDataset,
  onFilterPapersByDataset,
}: DatasetsViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const countLinkedPapers = (ds: Dataset) =>
    papers.filter(
      (p) =>
        p.dataset_id === ds.id ||
        (p.used_dataset &&
          p.used_dataset.toLowerCase() === ds.name.toLowerCase())
    ).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onAddDataset({
        name: name.trim(),
        link: link.trim(),
        remarks: remarks.trim(),
      });
      setName('');
      setLink('');
      setRemarks('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Datasets</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Track benchmark and custom datasets referenced across your papers.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dataset</span>
          </button>
        )}
      </div>

      {showAdd && canEdit && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Dataset Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. LIDC-IDRI"
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm focus:outline-none focus:border-neutral-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Link
            </label>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://..."
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm focus:outline-none focus:border-neutral-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Remarks / Comments
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Size, license, class balance..."
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm focus:outline-none focus:border-neutral-500"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded border border-[var(--border)] px-3 py-1.5 text-xs hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Dataset'}
            </button>
          </div>
        </form>
      )}

      <div className="hidden md:block rounded-lg border border-[var(--border)] overflow-x-auto bg-[var(--bg)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
              <th className="p-3 font-medium">Dataset Name / Link</th>
              <th className="p-3 font-medium">Remarks / Comments</th>
              <th className="p-3 font-medium w-28">Papers</th>
              {canEdit && <th className="p-3 font-medium w-16 text-right">Action</th>}
            </tr>
          </thead>
          <tbody>
            {datasets.length === 0 ? (
              <tr>
                <td
                  colSpan={canEdit ? 4 : 3}
                  className="p-8 text-center text-[var(--fg-muted)]"
                >
                  No datasets added in this workspace yet.
                </td>
              </tr>
            ) : (
              datasets.map((ds) => {
                const count = countLinkedPapers(ds);
                return (
                  <tr
                    key={ds.id}
                    className="border-b last:border-b-0 border-[var(--border)] hover:bg-[var(--bg-subtle)]"
                  >
                    <td className="p-3 align-top font-medium">
                      <div className="font-heading">{ds.name}</div>
                      {ds.created_by_name && (
                        <div className="text-[11px] font-normal text-[var(--fg-muted)] mt-0.5">
                          Added by {ds.created_by_name}
                        </div>
                      )}
                      {ds.link && (
                        <a
                          href={ds.link}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-normal text-[var(--fg-muted)] underline hover:text-[var(--fg)]"
                        >
                          <span>{ds.link}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>
                    <td className="p-3 align-top text-[var(--fg-muted)] leading-relaxed">
                      {ds.remarks || '—'}
                    </td>
                    <td className="p-3 align-top">
                      <button
                        type="button"
                        onClick={() => onFilterPapersByDataset(ds.name)}
                        className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] hover:bg-[var(--bg-muted)] cursor-pointer"
                      >
                        {count} paper{count === 1 ? '' : 's'}
                      </button>
                    </td>
                    {canEdit && (
                      <td className="p-3 align-top text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove dataset "${ds.name}"?`)) {
                              onDeleteDataset(ds.id);
                            }
                          }}
                          className="p-1 text-red-600 dark:text-red-400 hover:bg-[var(--bg-muted)] rounded cursor-pointer"
                          title="Delete dataset"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="md:hidden space-y-3">
        {datasets.length === 0 ? (
          <div className="rounded-lg border border-[var(--border)] p-6 text-center text-xs text-[var(--fg-muted)]">
            No datasets added in this workspace yet.
          </div>
        ) : (
          datasets.map((ds) => {
            const count = countLinkedPapers(ds);
            return (
              <div
                key={ds.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-heading text-sm font-medium">
                    {ds.name}
                    {ds.created_by_name && (
                      <div className="text-[11px] font-sans font-normal text-[var(--fg-muted)] mt-0.5">
                        Added by {ds.created_by_name}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onFilterPapersByDataset(ds.name)}
                      className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] hover:bg-[var(--bg-muted)] cursor-pointer"
                    >
                      {count} paper{count === 1 ? '' : 's'}
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remove dataset "${ds.name}"?`)) {
                            onDeleteDataset(ds.id);
                          }
                        }}
                        className="p-1 text-red-600 dark:text-red-400 hover:bg-[var(--bg-muted)] rounded cursor-pointer"
                        title="Delete dataset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {ds.remarks && (
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {ds.remarks}
                  </p>
                )}
                {ds.link && (
                  <a
                    href={ds.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] underline break-all"
                  >
                    <span>{ds.link}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
