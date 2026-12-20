'use client';

import { useMemo, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import {
  ChecklistItem,
  Dataset,
  PDF_STATUS_OPTIONS,
  Paper,
  Q_FIELDS,
  READING_STATUS_OPTIONS,
  ReadingStatus,
  WorkspaceMember,
  getCustomReadingQuestions,
} from '@/lib/types';

export type PaperFormValues = {
  assigned_person: string;
  title: string;
  paper_link: string;
  pdf_status: string;
  reading_status: ReadingStatus;
  research_gap: string;
  used_dataset: string;
  dataset_id: string | null;
  summary_repo: string;
  remarks: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  q5: string;
  q6: string;
  q7: string;
  q8: string;
  q9: string;
  custom_answers: Record<string, string>;
};

interface PaperFormModalProps {
  initialPaper: Paper | null;
  datasets: Dataset[];
  checklist: ChecklistItem[];
  members: WorkspaceMember[];
  defaultPersonName: string;
  onSave: (values: PaperFormValues, existingId?: string) => Promise<void>;
  onClose: () => void;
}

export function PaperFormModal({
  initialPaper,
  datasets,
  checklist,
  members,
  defaultPersonName,
  onSave,
  onClose,
}: PaperFormModalProps) {
  const [showGuideDesktop, setShowGuideDesktop] = useState(true);
  const [mobileView, setMobileView] = useState<'form' | 'guide'>('form');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const memberNames = useMemo(() => {
    const names = new Set<string>();
    members.forEach((m) => {
      const n = (m.member_name ?? '').trim();
      if (n) names.add(n);
    });
    if (defaultPersonName.trim()) {
      names.add(defaultPersonName.trim());
    }
    if (initialPaper?.assigned_person?.trim()) {
      names.add(initialPaper.assigned_person.trim());
    }
    return Array.from(names);
  }, [members, defaultPersonName, initialPaper]);

  const pdfOptions = useMemo(() => {
    const list: string[] = [...PDF_STATUS_OPTIONS];
    const current = initialPaper?.pdf_status?.trim();
    if (current && !list.includes(current)) {
      list.unshift(current);
    }
    return list;
  }, [initialPaper]);

  const [values, setValues] = useState<PaperFormValues>({
    assigned_person:
      initialPaper?.assigned_person ??
      (defaultPersonName.trim() || memberNames[0] || ''),
    title: initialPaper?.title ?? '',
    paper_link: initialPaper?.paper_link ?? '',
    pdf_status: initialPaper?.pdf_status ?? 'Pending',
    reading_status: initialPaper?.reading_status ?? 'To Read',
    research_gap: initialPaper?.research_gap ?? '',
    used_dataset: initialPaper?.used_dataset ?? '',
    dataset_id: initialPaper?.dataset_id ?? null,
    summary_repo: initialPaper?.summary_repo ?? '',
    remarks: initialPaper?.remarks ?? '',
    q1: initialPaper?.q1 ?? '',
    q2: initialPaper?.q2 ?? '',
    q3: initialPaper?.q3 ?? '',
    q4: initialPaper?.q4 ?? '',
    q5: initialPaper?.q5 ?? '',
    q6: initialPaper?.q6 ?? '',
    q7: initialPaper?.q7 ?? '',
    q8: initialPaper?.q8 ?? '',
    q9: initialPaper?.q9 ?? '',
    custom_answers: initialPaper?.custom_answers ?? {},
  });

  const considerations = checklist.filter(
    (c) => c.section === 'writing_considerations'
  );
  const readingQuestions = checklist.filter(
    (c) => c.section === 'reading_questions'
  );
  const customQuestions = getCustomReadingQuestions(checklist);

  const handleDatasetSelect = (datasetId: string) => {
    if (!datasetId) {
      setValues((v) => ({ ...v, dataset_id: null }));
      return;
    }
    const ds = datasets.find((d) => d.id === datasetId);
    setValues((v) => ({
      ...v,
      dataset_id: datasetId,
      used_dataset: ds ? ds.name : v.used_dataset,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.title.trim()) {
      setError('Paper title is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(values, initialPaper?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save paper.');
    } finally {
      setSaving(false);
    }
  };

  const guidePanel = (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)] mb-2">
          Things to Consider (Summary)
        </h3>
        <ul className="space-y-2 text-xs">
          {considerations.map((c) => (
            <li
              key={c.id}
              className="rounded border border-[var(--border)] bg-[var(--bg)] p-2.5"
            >
              <div className="font-medium">{c.title}</div>
              {c.description && (
                <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                  {c.description}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)] mb-2">
          Reading Checklist
        </h3>
        <ul className="space-y-2 text-xs">
          {readingQuestions.map((q) => (
            <li
              key={q.id}
              className="rounded border border-[var(--border)] bg-[var(--bg)] p-2.5"
            >
              <div className="font-medium font-mono">
                {q.code ? `${q.code}. ` : ''}
                {q.title}
              </div>
              {q.description && (
                <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                  {q.description}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 sm:p-4">
      <div className="w-full max-w-6xl h-[100dvh] sm:h-[92vh] flex flex-col sm:rounded-lg border border-[var(--border)] bg-[var(--bg)] shadow-xl">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            {initialPaper ? 'Edit Paper Entry' : 'Add New Paper'}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setMobileView((v) => (v === 'form' ? 'guide' : 'form'))
              }
              className="lg:hidden inline-flex items-center gap-1.5 rounded border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{mobileView === 'form' ? 'CheckList' : 'Back to Form'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGuideDesktop((g) => !g)}
              className="hidden lg:inline-flex items-center gap-1.5 rounded border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{showGuideDesktop ? 'Hide CheckList' : 'Show CheckList'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
            <div
              className={`${
                mobileView === 'guide' ? 'hidden lg:block' : 'block'
              } ${
                showGuideDesktop ? 'lg:col-span-8' : 'lg:col-span-12'
              } overflow-y-auto p-4 sm:p-5 space-y-4`}
            >
              {error && (
                <div className="rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Paper Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={values.title}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, title: e.target.value }))
                    }
                    placeholder="Enter the full paper title"
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Assigned Person&apos;s Name
                  </label>
                  <select
                    value={values.assigned_person}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        assigned_person: e.target.value,
                      }))
                    }
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  >
                    <option value="">Unassigned</option>
                    {memberNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Paper Link (DOI / URL)
                  </label>
                  <input
                    type="url"
                    value={values.paper_link}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, paper_link: e.target.value }))
                    }
                    placeholder="Enter paper URL or DOI link (https://...)"
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    PDF Accessibility Status
                  </label>
                  <select
                    value={values.pdf_status}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, pdf_status: e.target.value }))
                    }
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  >
                    {pdfOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Reading Status
                  </label>
                  <select
                    value={values.reading_status}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        reading_status: e.target.value as ReadingStatus,
                      }))
                    }
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  >
                    {READING_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Link Saved Dataset (optional)
                  </label>
                  <select
                    value={values.dataset_id ?? ''}
                    onChange={(e) => handleDatasetSelect(e.target.value)}
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  >
                    <option value="">— Custom / Unlinked —</option>
                    {datasets.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Used Dataset (Display Name)
                  </label>
                  <input
                    type="text"
                    value={values.used_dataset}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, used_dataset: e.target.value }))
                    }
                    placeholder="Enter dataset name (e.g. Kaggle — Lung Cancer Detection)"
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Repository of the Summary
                  </label>
                  <input
                    type="text"
                    value={values.summary_repo}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, summary_repo: e.target.value }))
                    }
                    placeholder="Enter summary repository URL or TBA"
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Remarks or Comments
                  </label>
                  <input
                    type="text"
                    value={values.remarks}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, remarks: e.target.value }))
                    }
                    placeholder="Enter remarks or follow-up notes for your team"
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Lackings of the Paper or Research Gap
                  </label>
                  <textarea
                    rows={2}
                    value={values.research_gap}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, research_gap: e.target.value }))
                    }
                    placeholder="Describe key limitations, missing baselines, or research gaps..."
                    className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border)] space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                  Reading Summary (Q1–Q9
                  {customQuestions.length > 0
                    ? ` + ${customQuestions.length} Custom`
                    : ''}
                  )
                </h3>
                {Q_FIELDS.map(({ key, code, label, prompt }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium mb-0.5">
                      <span className="font-mono">{code}.</span> {label}
                    </label>
                    <p className="text-[11px] text-[var(--fg-muted)] mb-1">
                      {prompt}
                    </p>
                    <textarea
                      rows={2}
                      value={values[key]}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, [key]: e.target.value }))
                      }
                      placeholder={`Enter your summary for ${code} (${label})...`}
                      className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                    />
                  </div>
                ))}

                {customQuestions.map((cq) => (
                  <div key={cq.id}>
                    <label className="block text-xs font-medium mb-0.5">
                      {cq.code ? (
                        <span className="font-mono">{cq.code}. </span>
                      ) : null}
                      {cq.title}
                    </label>
                    {cq.description && (
                      <p className="text-[11px] text-[var(--fg-muted)] mb-1">
                        {cq.description}
                      </p>
                    )}
                    <textarea
                      rows={2}
                      value={values.custom_answers[cq.id] ?? ''}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          custom_answers: {
                            ...v.custom_answers,
                            [cq.id]: e.target.value,
                          },
                        }))
                      }
                      placeholder={`Enter your notes for ${cq.title}...`}
                      className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            {mobileView === 'guide' && (
              <aside className="lg:hidden border-t border-[var(--border)] bg-[var(--bg-subtle)] overflow-y-auto p-4">
                {guidePanel}
              </aside>
            )}

            {showGuideDesktop && (
              <aside className="hidden lg:block lg:col-span-4 border-l border-[var(--border)] bg-[var(--bg-subtle)] overflow-y-auto p-4">
                {guidePanel}
              </aside>
            )}
          </div>

          <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2 bg-[var(--bg)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[var(--border)] px-4 py-2 sm:py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 sm:py-1.5 text-xs font-medium disabled:opacity-50 hover:opacity-90 cursor-pointer"
            >
              {saving ? 'Saving...' : initialPaper ? 'Save Changes' : 'Add Paper'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
