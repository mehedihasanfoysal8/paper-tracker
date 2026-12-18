'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AI_PROVIDER_PRESETS } from '@/lib/ai';
import { AIProviderId, AISettings } from '@/lib/types';

interface AISettingsModalProps {
  initialSettings: AISettings;
  onSave: (next: AISettings) => void;
  onClose: () => void;
}

export function AISettingsModal({
  initialSettings,
  onSave,
  onClose,
}: AISettingsModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const [provider, setProvider] = useState<AIProviderId>(initialSettings.provider);
  const [model, setModel] = useState(initialSettings.model);
  const [apiKey, setApiKey] = useState(initialSettings.apiKey);
  const [baseUrl, setBaseUrl] = useState(initialSettings.baseUrl ?? '');

  const preset = AI_PROVIDER_PRESETS[provider];

  const handleProviderChange = (nextProvider: AIProviderId) => {
    setProvider(nextProvider);
    setModel(AI_PROVIDER_PRESETS[nextProvider].defaultModel);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      provider,
      model: model.trim() || preset.defaultModel,
      apiKey: apiKey.trim(),
      baseUrl: baseUrl.trim(),
    });
    onClose();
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Your API key is stored only in your browser&apos;s{' '}
            <code className="font-mono">localStorage</code> and is never saved
            to the database. Use any model to ask questions about your papers.
          </p>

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
              {(Object.keys(AI_PROVIDER_PRESETS) as AIProviderId[]).map((id) => (
                <option key={id} value={id}>
                  {AI_PROVIDER_PRESETS[id].label}
                </option>
              ))}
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
              placeholder={preset.defaultModel}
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
                placeholder="https://api.groq.com/openai/v1"
                required
                className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono focus:outline-none focus:border-neutral-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
              Personal API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={preset.placeholder}
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono focus:outline-none focus:border-neutral-500"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => {
                setApiKey('');
                onSave({ provider, model, apiKey: '', baseUrl });
                onClose();
              }}
              className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Clear Key
            </button>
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
                className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
