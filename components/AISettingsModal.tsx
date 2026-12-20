'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { AI_PROVIDER_PRESETS } from '@/lib/ai';
import { AIProviderId, AISettingsSummary } from '@/lib/types';

interface AISettingsModalProps {
  initialSettings: AISettingsSummary;
  isSignedIn: boolean;
  onSaved: (next: AISettingsSummary) => void;
  onClose: () => void;
}

export function AISettingsModal({
  initialSettings,
  isSignedIn,
  onSaved,
  onClose,
}: AISettingsModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const [provider, setProvider] = useState<AIProviderId>(
    initialSettings.provider
  );
  const [model, setModel] = useState(initialSettings.model);
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(initialSettings.baseUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preset = AI_PROVIDER_PRESETS[provider];

  const handleProviderChange = (nextProvider: AIProviderId) => {
    setProvider(nextProvider);
    setModel(AI_PROVIDER_PRESETS[nextProvider].defaultModel);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) return;
    if (!initialSettings.hasApiKey && !apiKey.trim()) {
      setError('Please enter your personal API key.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model: model.trim() || preset.defaultModel,
          baseUrl: baseUrl.trim(),
          apiKey: apiKey.trim(),
          clearKey: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save API settings.');
        return;
      }
      onSaved(data as AISettingsSummary);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    if (!isSignedIn) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model: model.trim() || preset.defaultModel,
          baseUrl: baseUrl.trim(),
          clearKey: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to clear API key.');
        return;
      }
      onSaved(data as AISettingsSummary);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--bg)] p-5 shadow-lg">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <h2 className="text-sm font-semibold">Personal AI API Key (BYOK)</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Personal API keys are saved securely to your account in the
              database so you can use Ask AI across devices. Please sign in or
              create an account first.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
              <Link
                href="/api-guide"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] underline"
              >
                <span>How to get an API key</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  href="/login?mode=signup"
                  className="rounded border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
                >
                  Register
                </Link>
                <Link
                  href="/login"
                  className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Your API key is saved privately in your account (owner-only RLS—no
              teammates can see it). Ask AI only reads papers and datasets from
              your currently active Personal or Team workspace.
            </p>

            {error && (
              <div className="rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                Provider
              </label>
              <select
                value={provider}
                onChange={(e) =>
                  handleProviderChange(e.target.value as AIProviderId)
                }
                className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
              >
                {(Object.keys(AI_PROVIDER_PRESETS) as AIProviderId[]).map(
                  (id) => (
                    <option key={id} value={id}>
                      {AI_PROVIDER_PRESETS[id].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                Model ID
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={`Enter model ID (e.g. ${preset.defaultModel})`}
                required
                className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono focus:outline-none focus:border-neutral-500"
              />
              {preset.models.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {preset.models.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModel(m)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-mono cursor-pointer ${
                        model === m
                          ? 'border-neutral-900 dark:border-neutral-100 bg-[var(--bg-muted)]'
                          : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {provider === 'custom' && (
              <div>
                <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                  Base URL (OpenAI-compatible)
                </label>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="Enter OpenAI-compatible Base URL (e.g. https://api.groq.com/openai/v1)"
                  required
                  className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono focus:outline-none focus:border-neutral-500"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-[var(--fg-muted)]">
                  Personal API Key
                </label>
                <Link
                  href="/api-guide"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] underline"
                >
                  <span>Where to get API key?</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  initialSettings.hasApiKey
                    ? `Saved (${initialSettings.keyPreview}) — leave blank to keep`
                    : `Enter your API key (${preset.placeholder})`
                }
                className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono focus:outline-none focus:border-neutral-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
              {initialSettings.hasApiKey ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleClearKey}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer disabled:opacity-50"
                >
                  Clear Key
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save to Account'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
