'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  ChecklistItem,
  Paper,
  Q_FIELDS,
  getCustomReadingQuestions,
} from '@/lib/types';

interface CompareModalProps {
  papers: Paper[];
  checklist: ChecklistItem[];
  onClose: () => void;
}

export function CompareModal({ papers, checklist, onClose }: CompareModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const customQuestions = getCustomReadingQuestions(checklist);
  const rows: { label: string; getValue: (p: Paper) => string }[] = [
    { label: 'Assigned Person', getValue: (p) => p.assigned_person || '—' },
    { label: 'Reading Status', getValue: (p) => p.reading_status },
    { label: 'PDF Status', getValue: (p) => p.pdf_status },
    { label: 'Used Dataset', getValue: (p) => p.used_dataset || '—' },
    {
      label: 'Lackings / Research Gap',
      getValue: (p) => p.research_gap || '—',
    },
    { label: 'Remarks', getValue: (p) => p.remarks || '—' },
    ...Q_FIELDS.map(({ key, code, label }) => ({
      label: `${code}. ${label}`,
      getValue: (p: Paper) => p[key] || '—',
    })),
    ...customQuestions.map((cq) => ({
      label: cq.code ? `${cq.code}. ${cq.title}` : cq.title,
      getValue: (p: Paper) => p.custom_answers?.[cq.id] || '—',
    })),
  ];

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-3 sm:p-5"
    >
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg)] shadow-xl">
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            Side-by-Side Comparison ({papers.length} papers)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 bg-[var(--bg-subtle)] border-b border-[var(--border)]">
              <tr>
                <th className="w-44 text-left p-3 font-semibold text-[var(--fg-muted)] border-r border-[var(--border)]">
                  Field
                </th>
                {papers.map((p) => (
                  <th
                    key={p.id}
                    className="text-left p-3 font-semibold min-w-[240px] border-r last:border-r-0 border-[var(--border)]"
                  >
                    {p.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.label}
                  className="border-b border-[var(--border)] align-top"
                >
                  <td className="p-3 font-medium text-[var(--fg-muted)] bg-[var(--bg-subtle)] border-r border-[var(--border)]">
                    {row.label}
                  </td>
                  {papers.map((p) => (
                    <td
                      key={p.id}
                      className="p-3 whitespace-pre-wrap leading-relaxed border-r last:border-r-0 border-[var(--border)]"
                    >
                      {row.getValue(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
