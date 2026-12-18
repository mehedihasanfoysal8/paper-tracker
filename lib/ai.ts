import {
  AIProviderId,
  AISettings,
  ChecklistItem,
  Paper,
  Q_FIELDS,
  getCustomReadingQuestions,
} from './types';

const STORAGE_KEY = 'pt-byok-ai-settings';

export const AI_PROVIDER_PRESETS: Record<
  AIProviderId,
  { label: string; defaultModel: string; models: string[]; placeholder: string }
> = {
  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    placeholder: 'sk-...',
  },
  gemini: {
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    placeholder: 'AIza...',
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-3-5-sonnet-latest',
    models: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'],
    placeholder: 'sk-ant-...',
  },
  openrouter: {
    label: 'OpenRouter',
    defaultModel: 'openai/gpt-4o-mini',
    models: [
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet',
      'google/gemini-2.5-flash',
    ],
    placeholder: 'sk-or-...',
  },
  custom: {
    label: 'Custom (OpenAI-Compatible)',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [],
    placeholder: 'Your provider API key',
  },
};

export function loadAISettings(): AISettings {
  if (typeof window === 'undefined') {
    return { provider: 'openai', model: 'gpt-4o-mini', apiKey: '', baseUrl: '' };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        provider: 'openai',
        model: 'gpt-4o-mini',
        apiKey: '',
        baseUrl: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<AISettings>;
    const provider: AIProviderId =
      parsed.provider && parsed.provider in AI_PROVIDER_PRESETS
        ? parsed.provider
        : 'openai';
    return {
      provider,
      model: parsed.model || AI_PROVIDER_PRESETS[provider].defaultModel,
      apiKey: parsed.apiKey || '',
      baseUrl: parsed.baseUrl || '',
    };
  } catch {
    return { provider: 'openai', model: 'gpt-4o-mini', apiKey: '', baseUrl: '' };
  }
}

export function saveAISettings(settings: AISettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function formatPapersContext(
  papers: Paper[],
  checklist: ChecklistItem[] = []
): string {
  const customQuestions = getCustomReadingQuestions(checklist);

  return papers
    .map((p, idx) => {
      const qs = Q_FIELDS.map(({ key, code, label }) => {
        const val = p[key];
        return val ? `${code} (${label}): ${val}` : null;
      });

      const customQs = customQuestions.map((cq) => {
        const val = p.custom_answers?.[cq.id];
        const prefix = cq.code ? `${cq.code} ` : '';
        return val ? `${prefix}(${cq.title}): ${val}` : null;
      });

      const allQs = [...qs, ...customQs].filter(Boolean).join('\n');

      return [
        `[Paper ${idx + 1}] ${p.title}`,
        `Assigned: ${p.assigned_person || 'Unassigned'} | Status: ${p.reading_status} | PDF: ${p.pdf_status}`,
        `Dataset: ${p.used_dataset || 'N/A'}`,
        `Research Gap: ${p.research_gap || 'N/A'}`,
        p.remarks ? `Remarks: ${p.remarks}` : null,
        allQs || 'No reading summary notes yet.',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n---\n\n');
}
