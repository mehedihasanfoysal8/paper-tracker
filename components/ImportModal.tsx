'use client';

import { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import {
  ImportedPaperPayload,
  mapRowsToPapers,
  parseDelimitedTable,
} from '@/lib/csv';

interface ImportModalProps {
  onImport: (rows: ImportedPaperPayload[]) => Promise<void>;
  onClose: () => void;
}

export function ImportModal({ onImport, onClose }: ImportModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewRows = rawText.trim()
    ? mapRowsToPapers(parseDelimitedTable(rawText))
    : [];

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewRows.length === 0) {
      setError('No valid paper rows detected. Ensure Paper Title is present.');
      return;
    }
    setImporting(true);
    setError(null);
    try {
      await onImport(previewRows);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[var(--border)] bg-[var(--bg)] p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <h2 className="text-sm font-semibold">
            Import from Google Sheets (CSV / TSV)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Copy rows directly from Google Sheets (including headers) and paste
            below, or upload a <code className="font-mono">.csv</code> /{' '}
            <code className="font-mono">.tsv</code> export.
          </p>

          <div>
            <label className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Choose CSV / TSV file</span>
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFile}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={8}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste CSV or TSV rows copied from Google Sheets here..."
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-3 text-xs font-mono focus:outline-none focus:border-neutral-500"
          />

          <div className="text-xs text-[var(--fg-muted)]">
            Detected papers ready to import:{' '}
            <strong className="text-[var(--fg)]">{previewRows.length}</strong>
          </div>

          {error && (
            <div className="rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importing || previewRows.length === 0}
              className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium disabled:opacity-50 hover:opacity-90 cursor-pointer"
            >
              {importing
                ? 'Importing...'
                : `Import ${previewRows.length} Paper${previewRows.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
