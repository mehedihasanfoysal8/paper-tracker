export type WorkspaceKind = 'personal' | 'team' | 'template';
export type MemberRole = 'owner' | 'editor' | 'viewer';
export type ReadingStatus = 'To Read' | 'Reading' | 'Reviewed';

export interface Workspace {
  id: string;
  name: string;
  kind: WorkspaceKind;
  owner_id: string | null;
  invite_code: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MemberRole;
  member_name: string | null;
  joined_at: string;
}

export interface Dataset {
  id: string;
  workspace_id: string;
  name: string;
  link: string | null;
  remarks: string | null;
  created_by: string | null;
  created_by_name: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Paper {
  id: string;
  workspace_id: string;
  assigned_person: string;
  title: string;
  paper_link: string | null;
  pdf_status: string;
  reading_status: ReadingStatus;
  research_gap: string | null;
  used_dataset: string | null;
  dataset_id: string | null;
  summary_repo: string | null;
  remarks: string | null;
  q1: string | null;
  q2: string | null;
  q3: string | null;
  q4: string | null;
  q5: string | null;
  q6: string | null;
  q7: string | null;
  q8: string | null;
  q9: string | null;
  checklist_checked: string[];
  custom_answers: Record<string, string>;
  created_by: string | null;
  created_by_name: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  workspace_id: string;
  section: 'writing_considerations' | 'reading_questions';
  code: string | null;
  title: string;
  description: string | null;
  sort_order: number;
  is_predefined: boolean;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

export type AuditEntityType =
  | 'paper'
  | 'dataset'
  | 'checklist'
  | 'member'
  | 'workspace';

export type AuditAction =
  | 'created'
  | 'updated'
  | 'deleted'
  | 'joined'
  | 'left'
  | 'role_changed';

export interface AuditLog {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  actor_name: string;
  actor_email: string | null;
  entity_type: AuditEntityType;
  entity_id: string | null;
  entity_title: string;
  action: AuditAction;
  details: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type AIProviderId =
  | 'openai'
  | 'gemini'
  | 'anthropic'
  | 'openrouter'
  | 'custom';

export interface AISettingsSummary {
  provider: AIProviderId;
  model: string;
  baseUrl: string;
  hasApiKey: boolean;
  keyPreview: string;
}

export const Q_FIELDS: ReadonlyArray<{
  key: 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'q6' | 'q7' | 'q8' | 'q9';
  code: string;
  label: string;
  prompt: string;
}> = [
  {
    key: 'q1',
    code: 'Q1',
    label: 'Problem & Importance',
    prompt: 'What problem do the authors address and why is it important?',
  },
  {
    key: 'q2',
    code: 'Q2',
    label: 'Data & Collection',
    prompt:
      'What data is used (source, size, timeframe, splits, collection process, ethics or consent)?',
  },
  {
    key: 'q3',
    code: 'Q3',
    label: 'Features / Inputs',
    prompt:
      'What features or inputs are used, and how were they selected or engineered?',
  },
  {
    key: 'q4',
    code: 'Q4',
    label: 'Methods & Pipeline',
    prompt:
      'What methods or models are applied, and what is the overall pipeline?',
  },
  {
    key: 'q5',
    code: 'Q5',
    label: 'Baselines',
    prompt: 'What baselines are used for comparison, and why were they chosen?',
  },
  {
    key: 'q6',
    code: 'Q6',
    label: 'Evaluation & Metrics',
    prompt:
      'How is performance evaluated (metrics, experimental setup, statistical tests, user studies if applicable)?',
  },
  {
    key: 'q7',
    code: 'Q7',
    label: 'Key Results',
    prompt:
      'What are the key results with numbers, and how do they compare to baselines or prior work?',
  },
  {
    key: 'q8',
    code: 'Q8',
    label: 'Limitations & Biases',
    prompt: 'What are the limitations and potential biases?',
  },
  {
    key: 'q9',
    code: 'Q9',
    label: 'Reproducibility & Artifacts',
    prompt: 'Is code, data, or other artifacts available to enable replication?',
  },
];

export const PDF_STATUS_OPTIONS = [
  'Accessible (local copy available)',
  'Accessible (online / open access)',
  'Accessible (via institutional access)',
  'Preprint available (arXiv / bioRxiv / SSRN)',
  'Paywalled / Paid',
  'Abstract only (full PDF unavailable)',
  'Request sent to author',
  'Not Found',
  'Pending',
] as const;

export const READING_STATUS_OPTIONS: ReadingStatus[] = [
  'To Read',
  'Reading',
  'Reviewed',
];

const PREDEFINED_Q_CODES = new Set([
  'Q1',
  'Q2',
  'Q3',
  'Q4',
  'Q5',
  'Q6',
  'Q7',
  'Q8',
  'Q9',
]);

export function getCustomReadingQuestions(
  checklist: ChecklistItem[]
): ChecklistItem[] {
  return checklist.filter(
    (item) =>
      item.section === 'reading_questions' &&
      (!item.is_predefined ||
        !item.code ||
        !PREDEFINED_Q_CODES.has(item.code.toUpperCase()))
  );
}
