'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { AI_PROVIDER_PRESETS } from '@/lib/ai';
import { AISettingsSummary, WorkspaceKind } from '@/lib/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface WorkspaceAIPanelProps {
  workspaceId: string;
  workspaceKind: WorkspaceKind;
  paperId?: string;
  paperCount: number;
  scopeTitle: string;
  isSignedIn: boolean;
  aiSettings: AISettingsSummary;
  onOpenSettings: () => void;
  onClose?: () => void;
  inline?: boolean;
}

function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="text-sm leading-relaxed space-y-2.5 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h3 className="text-base font-semibold mt-3 mb-1">{children}</h3>
          ),
          h2: ({ children }) => (
            <h3 className="text-sm font-semibold mt-3 mb-1">{children}</h3>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold mt-2.5 mb-1">{children}</h3>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1.5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1.5">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-[var(--fg)]">{children}</strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[var(--border)] pl-3 text-[var(--fg-muted)] italic">
              {children}
            </blockquote>
          ),
          code: ({ children, className }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <code className="block rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-3 text-xs font-mono overflow-x-auto">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-xs font-mono">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <pre className="my-2">{children}</pre>,
          table: ({ children }) => (
            <div className="overflow-x-auto my-2">
              <table className="w-full border-collapse text-xs border border-[var(--border)]">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-left font-medium">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-[var(--border)] px-2.5 py-1.5">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export function WorkspaceAIPanel({
  workspaceId,
  workspaceKind,
  paperId,
  paperCount,
  scopeTitle,
  isSignedIn,
  aiSettings,
  onOpenSettings,
  onClose,
  inline = false,
}: WorkspaceAIPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);

  useEffect(() => {
    if (inline || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inline, onClose]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || streaming) return;
    if (!isSignedIn || !aiSettings.hasApiKey) {
      onOpenSettings();
      return;
    }

    setError(null);
    msgCounterRef.current += 1;
    const turn = msgCounterRef.current;
    const userMsg: ChatMessage = {
      id: `u-${turn}`,
      role: 'user',
      content: trimmed,
    };
    const assistantId = `a-${turn}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: 'assistant', content: '' },
    ]);
    setInput('');
    setStreaming(true);

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          paperId,
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError(data.error || 'Request failed.');
        return;
      }

      if (!res.body) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setError('Empty response stream.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let hasText = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        hasText = true;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: m.content + chunk } : m
          )
        );
      }

      if (!hasText) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'No response returned from the model.' }
              : m
          )
        );
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setStreaming(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const quickPrompts = [
    'Summarize the common research gaps across these papers.',
    'Which datasets and evaluation metrics are used?',
    'Compare the strengths and limitations noted here.',
  ];

  let content: React.ReactNode;

  if (!isSignedIn) {
    content = (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Lock className="w-4 h-4" />
          <span>Sign in required for Ask AI</span>
        </div>
        <p className="text-[var(--fg-muted)] leading-relaxed">
          To use Ask AI, please sign in or register so your personal API key can
          be saved securely in your account and AI can query your Personal or
          Team workspace data.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href="/login"
            className="rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 font-medium hover:opacity-90"
          >
            Sign in
          </Link>
          <Link
            href="/login?mode=signup"
            className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-medium hover:bg-[var(--bg-muted)]"
          >
            Register
          </Link>
          <Link
            href="/api-guide"
            className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--fg)] underline ml-auto"
          >
            <span>API Key Guide</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>
    );
  } else if (workspaceKind === 'template') {
    content = (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2 text-xs">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Lock className="w-4 h-4" />
          <span>Ask AI is disabled on the Open Template</span>
        </div>
        <p className="text-[var(--fg-muted)] leading-relaxed">
          Switch to your <strong>Personal Workspace</strong> or a{' '}
          <strong>Team Workspace</strong> (or click{' '}
          <strong>Clone to My Workspace</strong>) to ask AI questions strictly
          grounded in your own papers and datasets.
        </p>
      </div>
    );
  } else {
    content = (
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Top context + model bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)] text-xs text-[var(--fg-muted)] shrink-0">
          <span className="truncate">
            Scope: <strong className="text-[var(--fg)]">{scopeTitle}</strong> (
            {paperCount} paper{paperCount === 1 ? '' : 's'} · {workspaceKind})
          </span>
          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                disabled={streaming}
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 hover:bg-[var(--bg-muted)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer disabled:opacity-50"
                title="Clear conversation"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 hover:bg-[var(--bg-muted)] text-[var(--fg)] cursor-pointer"
            >
              <KeyRound className="w-3 h-3" />
              <span>
                {aiSettings.hasApiKey
                  ? `${AI_PROVIDER_PRESETS[aiSettings.provider].label} · ${aiSettings.model}`
                  : 'Set API Key'}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable conversation thread */}
        <div className="flex-1 min-h-0 overflow-y-auto py-4 space-y-4 pr-1">
          {!aiSettings.hasApiKey && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--fg-muted)] flex flex-wrap items-center justify-between gap-2">
              <span>
                No personal API key saved in your account yet. Click{' '}
                <strong>Set API Key</strong> to add one.
              </span>
              <Link
                href="/api-guide"
                className="inline-flex items-center gap-1 text-[var(--fg)] underline shrink-0"
              >
                <span>API Key Guide</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="py-6 space-y-3">
              <p className="text-xs text-[var(--fg-muted)]">
                Ask any question about the papers and datasets in{' '}
                <strong className="text-[var(--fg)]">{scopeTitle}</strong>.
                Follow-up questions remember the conversation above.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => void sendQuestion(qp)}
                    className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer text-left"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              const isThinking =
                msg.role === 'assistant' &&
                streaming &&
                isLast &&
                msg.content.length === 0;
              const isStreamingText =
                msg.role === 'assistant' &&
                streaming &&
                isLast &&
                msg.content.length > 0;

              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--fg-muted)]">
                      <span>{aiSettings.model}</span>
                      {msg.content && !isStreamingText && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(msg.content);
                            setCopiedId(msg.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 hover:text-[var(--fg)] cursor-pointer"
                          title="Copy answer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {isThinking ? (
                      <div className="flex items-center gap-2 py-1 text-xs text-[var(--fg-muted)]">
                        <span className="inline-flex gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse [animation-delay:150ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse [animation-delay:300ms]" />
                        </span>
                        <span>Thinking...</span>
                      </div>
                    ) : (
                      <div>
                        <MarkdownMessage content={msg.content} />
                        {isStreamingText && (
                          <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-[var(--fg)] animate-pulse" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {error && (
            <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Bottom input composer */}
        <form
          onSubmit={handleSubmit}
          className="pt-3 border-t border-[var(--border)] shrink-0"
        >
          <div className="flex items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2 focus-within:border-neutral-500">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendQuestion(input);
                }
              }}
              placeholder="Ask a question about this workspace's papers... (Enter to send, Shift+Enter for new line)"
              className="flex-1 resize-none bg-transparent px-1.5 py-1 text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-2 text-xs font-medium disabled:opacity-40 hover:opacity-90 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{streaming ? 'Streaming' : 'Send'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (inline) {
    return <div className="h-full flex flex-col min-h-0">{content}</div>;
  }

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] sm:p-4"
    >
      <div className="w-full max-w-3xl h-[100dvh] sm:h-[82vh] flex flex-col sm:rounded-xl border border-[var(--border)] bg-[var(--bg)] shadow-xl">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[var(--border)] shrink-0">
          <h2 className="text-sm font-semibold">Ask AI (Workspace Scoped)</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label="Close Ask AI"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex-1 min-h-0 p-4 sm:p-5 flex flex-col">{content}</div>
      </div>
    </div>
  );
}
