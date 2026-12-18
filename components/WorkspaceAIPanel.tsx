'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Send, X } from 'lucide-react';
import { AI_PROVIDER_PRESETS, formatPapersContext } from '@/lib/ai';
import { AISettings, ChecklistItem, Paper } from '@/lib/types';

interface WorkspaceAIPanelProps {
  papers: Paper[];
  checklist?: ChecklistItem[];
  scopeTitle: string;
  aiSettings: AISettings;
  onOpenSettings: () => void;
  onClose?: () => void;
  inline?: boolean;
}

export function WorkspaceAIPanel({
  papers,
  checklist = [],
  scopeTitle,
  aiSettings,
  onOpenSettings,
  onClose,
  inline = false,
}: WorkspaceAIPanelProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (inline || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inline, onClose]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    if (!aiSettings.apiKey) {
      onOpenSettings();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const context = formatPapersContext(papers.slice(0, 25), checklist);
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: aiSettings.provider,
          model: aiSettings.model,
          apiKey: aiSettings.apiKey,
          baseUrl: aiSettings.baseUrl,
          question: question.trim(),
          context,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Request failed.');
      } else {
        setAnswer(data.answer);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'Summarize the common research gaps across these papers.',
    'Which datasets and evaluation metrics are used?',
    'Compare the strengths and limitations noted here.',
  ];

  const body = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
        <span>
          Scope: <strong className="text-[var(--fg)]">{scopeTitle}</strong> (
          {papers.length} paper{papers.length === 1 ? '' : 's'})
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 hover:bg-[var(--bg-muted)] text-[var(--fg)] cursor-pointer"
        >
          <KeyRound className="w-3 h-3" />
          <span>
            {aiSettings.apiKey
              ? `${AI_PROVIDER_PRESETS[aiSettings.provider].label} · ${aiSettings.model}`
              : 'Set API Key'}
          </span>
        </button>
      </div>

      {!aiSettings.apiKey && (
        <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--fg-muted)]">
          No personal API key configured yet. Click <strong>Set API Key</strong>{' '}
          above to enter your OpenAI, Gemini, Anthropic, OpenRouter, or custom
          model key.
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {quickPrompts.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => setQuestion(qp)}
            className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer text-left"
          >
            {qp}
          </button>
        ))}
      </div>

      <form onSubmit={handleAsk} className="space-y-2">
        <textarea
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask any question about the paper notes, research gaps, methods, or datasets..."
          className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-1.5 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium disabled:opacity-50 hover:opacity-90 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'Thinking...' : 'Ask'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {answer && (
        <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed whitespace-pre-wrap">
          {answer}
        </div>
      )}
    </div>
  );

  if (inline) {
    return body;
  }

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg)] shadow-lg">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]">
          <h2 className="text-sm font-semibold">Ask AI (Personal Key)</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="p-5 overflow-y-auto">{body}</div>
      </div>
    </div>
  );
}
