import {
  AIProviderId,
  AISettingsSummary,
  ChecklistItem,
  Dataset,
  Paper,
  Q_FIELDS,
  getCustomReadingQuestions,
} from './types';

export const AI_PROVIDER_PRESETS: Record<
  AIProviderId,
  { label: string; defaultModel: string; models: string[]; placeholder: string }
> = {
  gemini: {
    label: 'Google Gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    models: [
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash',
      'gemini-3.5-pro',
      'gemini-2.5-pro',
    ],
    placeholder: 'AIza...',
  },
  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    placeholder: 'sk-...',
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
    models: ['llama-3.3-70b-versatile', 'deepseek-chat'],
    placeholder: 'Your provider API key',
  },
};

export const DEFAULT_AI_SETTINGS: AISettingsSummary = {
  provider: 'gemini',
  model: 'gemini-3.5-flash-lite',
  baseUrl: '',
  hasApiKey: false,
  keyPreview: '',
};

export function maskApiKey(key: string | null | undefined): string {
  const k = (key ?? '').trim();
  if (!k) return '';
  if (k.length <= 8) return '••••••••';
  return `${k.slice(0, 4)}••••${k.slice(-4)}`;
}

export function formatWorkspaceContext(
  workspaceName: string,
  workspaceKind: string,
  papers: Paper[],
  checklist: ChecklistItem[] = [],
  datasets: Dataset[] = []
): string {
  const customQuestions = getCustomReadingQuestions(checklist);

  const papersBlock =
    papers.length === 0
      ? 'No papers recorded in this workspace yet.'
      : papers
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
              p.paper_link ? `Link: ${p.paper_link}` : null,
              `Dataset: ${p.used_dataset || 'N/A'}`,
              `Research Gap: ${p.research_gap || 'N/A'}`,
              p.remarks ? `Remarks: ${p.remarks}` : null,
              allQs || 'No reading summary notes yet.',
            ]
              .filter(Boolean)
              .join('\n');
          })
          .join('\n\n---\n\n');

  const datasetsBlock =
    datasets.length === 0
      ? ''
      : `\n\n=== WORKSPACE DATASETS (${datasets.length}) ===\n` +
        datasets
          .map(
            (d, i) =>
              `${i + 1}. ${d.name}${d.link ? ` (${d.link})` : ''}${
                d.remarks ? ` — ${d.remarks}` : ''
              }`
          )
          .join('\n');

  return `Workspace: ${workspaceName} (${workspaceKind})\n\n=== PAPERS (${papers.length}) ===\n${papersBlock}${datasetsBlock}`;
}
