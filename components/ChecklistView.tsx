'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ChecklistItem } from '@/lib/types';

interface ChecklistViewProps {
  items: ChecklistItem[];
  canEdit: boolean;
  onAddItem: (payload: {
    section: 'writing_considerations' | 'reading_questions';
    code: string;
    title: string;
    description: string;
  }) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
}

export function ChecklistView({
  items,
  canEdit,
  onAddItem,
  onDeleteItem,
}: ChecklistViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [section, setSection] = useState<
    'writing_considerations' | 'reading_questions'
  >('writing_considerations');
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const considerations = items.filter(
    (i) => i.section === 'writing_considerations'
  );
  const questions = items.filter((i) => i.section === 'reading_questions');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAddItem({
        section,
        code: code.trim(),
        title: title.trim(),
        description: description.trim(),
      });
      setCode('');
      setTitle('');
      setDescription('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Paper Reading Checklist</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Standard checklist items from the template are fixed and cannot be
            deleted; you can add custom items for your workspace.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </button>
        )}
      </div>

      {showAdd && canEdit && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Section
            </label>
            <select
              value={section}
              onChange={(e) =>
                setSection(
                  e.target.value as 'writing_considerations' | 'reading_questions'
                )
              }
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm"
            >
              <option value="writing_considerations">Writing Summary</option>
              <option value="reading_questions">Reading Questions</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Code (optional)
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. C9 or Q10"
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short checklist heading"
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed prompt or explanation"
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm"
            />
          </div>
          <div className="sm:col-span-4 flex justify-end gap-2">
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
              {saving ? 'Adding...' : 'Add Item'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-subtle)]">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Things to Consider While Writing a Paper Summary
            </h2>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {considerations.map((item) => (
              <li
                key={item.id}
                className="p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium">
                    {item.code ? (
                      <span className="font-mono text-xs text-[var(--fg-muted)] mr-1.5">
                        {item.code}
                      </span>
                    ) : null}
                    {item.title}
                  </div>
                  {item.description && (
                    <p className="text-xs text-[var(--fg-muted)] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                  {!item.is_predefined && item.created_by_name && (
                    <p className="text-[11px] text-[var(--fg-muted)] mt-1">
                      Added by {item.created_by_name}
                    </p>
                  )}
                </div>
                {canEdit && !item.is_predefined && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="p-1 text-[var(--fg-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    title="Remove custom checklist item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-subtle)]">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Answers to Look For During Paper Reading (Q1–Q9)
            </h2>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {questions.map((item) => (
              <li
                key={item.id}
                className="p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium">
                    {item.code ? (
                      <span className="font-mono text-xs text-[var(--fg-muted)] mr-1.5">
                        {item.code}.
                      </span>
                    ) : null}
                    {item.title}
                  </div>
                  {item.description && (
                    <p className="text-xs text-[var(--fg-muted)] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                  {!item.is_predefined && item.created_by_name && (
                    <p className="text-[11px] text-[var(--fg-muted)] mt-1">
                      Added by {item.created_by_name}
                    </p>
                  )}
                </div>
                {canEdit && !item.is_predefined && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="p-1 text-[var(--fg-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    title="Remove custom checklist item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
