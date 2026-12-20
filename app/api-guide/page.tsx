import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ExternalLink, KeyRound, ShieldCheck } from 'lucide-react';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'API Key Guide',
  description:
    'Step-by-step guide to creating personal AI API keys for Google Gemini, OpenAI, Anthropic Claude, OpenRouter, Groq, and DeepSeek.',
};

interface ProviderGuide {
  id: string;
  name: string;
  badge: string;
  url: string;
  urlLabel: string;
  recommendedModel: string;
  keyPrefix: string;
  baseUrl?: string;
  steps: string[];
}

const PROVIDER_GUIDES: ProviderGuide[] = [
  {
    id: 'gemini',
    name: 'Google Gemini (Google AI Studio)',
    badge: 'Free Tier Available · Recommended',
    url: 'https://aistudio.google.com/apikey',
    urlLabel: 'aistudio.google.com/apikey',
    recommendedModel: 'gemini-3.5-flash-lite',
    keyPrefix: 'AIza...',
    steps: [
      'Open Google AI Studio and sign in with your Google account.',
      'Click "Create API key" (select or create a Google Cloud project if prompted).',
      'Copy the generated key starting with AIza...',
      'In Paper Tracker, click "API Key" in the top bar, pick "Google Gemini", select gemini-3.5-flash-lite, paste your key, and click "Save to Account".',
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (Access 100+ Models with One Key)',
    badge: 'Free & Paid Models',
    url: 'https://openrouter.ai/keys',
    urlLabel: 'openrouter.ai/keys',
    recommendedModel: 'openai/gpt-4o-mini',
    keyPrefix: 'sk-or-...',
    steps: [
      'Sign in at OpenRouter and go to Keys.',
      'Click "Create Key", give it a name (e.g. Paper Tracker), and optionally set a credit limit.',
      'Copy the key starting with sk-or-...',
      'In Paper Tracker, choose "OpenRouter", pick a model (such as openai/gpt-4o-mini or google/gemini-2.5-flash), paste your key, and save.',
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI (GPT-4o / o3-mini)',
    badge: 'Pay-as-you-go',
    url: 'https://platform.openai.com/api-keys',
    urlLabel: 'platform.openai.com/api-keys',
    recommendedModel: 'gpt-4o-mini',
    keyPrefix: 'sk-...',
    steps: [
      'Sign in to the OpenAI Platform (separate from ChatGPT Plus subscription—requires API billing credits).',
      'Go to API Keys and click "+ Create new secret key".',
      'Copy the secret key immediately (it starts with sk-...).',
      'In Paper Tracker, select "OpenAI", choose gpt-4o-mini or gpt-4o, paste the key, and save.',
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    badge: 'Pay-as-you-go',
    url: 'https://console.anthropic.com/settings/keys',
    urlLabel: 'console.anthropic.com/settings/keys',
    recommendedModel: 'claude-3-5-sonnet-latest',
    keyPrefix: 'sk-ant-...',
    steps: [
      'Sign in to the Anthropic Console and ensure API credits are active under Billing.',
      'Open Settings → API Keys and click "Create Key".',
      'Copy the key starting with sk-ant-...',
      'In Paper Tracker, select "Anthropic Claude", choose claude-3-5-sonnet-latest, paste the key, and save.',
    ],
  },
  {
    id: 'custom',
    name: 'Groq / DeepSeek / Custom OpenAI-Compatible',
    badge: 'Fast / Free Tier Options',
    url: 'https://console.groq.com/keys',
    urlLabel: 'console.groq.com/keys (or platform.deepseek.com)',
    recommendedModel: 'llama-3.3-70b-versatile',
    keyPrefix: 'gsk_... / sk-...',
    baseUrl: 'https://api.groq.com/openai/v1',
    steps: [
      'For Groq (fast free tier): open console.groq.com/keys, click "Create API Key", and use Base URL https://api.groq.com/openai/v1 with model llama-3.3-70b-versatile.',
      'For DeepSeek: open platform.deepseek.com/api_keys, create a key, and use Base URL https://api.deepseek.com/v1 with model deepseek-chat.',
      'In Paper Tracker, select "Custom (OpenAI-Compatible)", enter the Base URL, Model ID, and your API key, then save.',
    ],
  },
];

export default function ApiGuidePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--fg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Paper Tracker</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 inline-flex items-center justify-center font-heading text-[10px] font-bold">
              PT
            </span>
            <span className="font-heading text-xs font-semibold">
              API Key Guide
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-semibold">
            How to Get Your Personal AI API Key
          </h1>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            Paper Tracker uses Bring-Your-Own-Key (BYOK) so every researcher can
            choose any AI model they prefer. Follow any provider guide below to
            create a key in under 2 minutes.
          </p>
        </div>

        <div className="pt-card rounded-xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Privacy, Storage & Workspace Rules</span>
          </div>
          <ul className="text-xs text-[var(--fg-muted)] space-y-1.5 list-disc pl-5 leading-relaxed">
            <li>
              <strong className="text-[var(--fg)]">Account Login Required:</strong>{' '}
              Sign in or register first so your API key can be saved securely in
              your account across devices.
            </li>
            <li>
              <strong className="text-[var(--fg)]">Private to You (RLS):</strong>{' '}
              Your API key is protected by per-user database Row Level Security—no
              teammates in a shared Team Workspace can view or use your key.
            </li>
            <li>
              <strong className="text-[var(--fg)]">Strict Workspace Isolation:</strong>{' '}
              When you ask AI inside a Team Workspace, it only reads that
              team&apos;s papers and datasets; inside your Personal Workspace, it
              only reads your personal papers and datasets. Ask AI is disabled on
              the public Open Template.
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          {PROVIDER_GUIDES.map((guide, index) => (
            <section
              key={guide.id}
              className="pt-card rounded-xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-semibold">
                      {index + 1}. {guide.name}
                    </h2>
                    <span className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]">
                      {guide.badge}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--fg-muted)]">
                    <span>
                      Model:{' '}
                      <code className="font-mono text-[var(--fg)]">
                        {guide.recommendedModel}
                      </code>
                    </span>
                    <span>
                      Key format:{' '}
                      <code className="font-mono text-[var(--fg)]">
                        {guide.keyPrefix}
                      </code>
                    </span>
                    {guide.baseUrl && (
                      <span>
                        Base URL:{' '}
                        <code className="font-mono text-[var(--fg)]">
                          {guide.baseUrl}
                        </code>
                      </span>
                    )}
                  </div>
                </div>

                <a
                  href={guide.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{guide.urlLabel}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <ol className="text-xs text-[var(--fg-muted)] space-y-1.5 list-decimal pl-5 leading-relaxed">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
