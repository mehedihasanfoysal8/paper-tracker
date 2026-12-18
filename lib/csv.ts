import {
  ChecklistItem,
  Paper,
  Q_FIELDS,
  getCustomReadingQuestions,
} from './types';

export const SHEET_HEADERS = [
  "Assigned Person's Name",
  'Paper Title',
  'Paper Link',
  'PDF Accessibility Status',
  'Lackings of the Paper or Research Gap',
  'Used Dataset',
  'Repository of the Summary',
  'Remarks or Comments',
  'Q1',
  'Q2',
  'Q3',
  'Q4',
  'Q5',
  'Q6',
  'Q7',
  'Q8',
  'Q9',
] as const;

function escapeCsvCell(value: string | null | undefined): string {
  const s = value ?? '';
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportPapersToCsv(
  papers: Paper[],
  checklist: ChecklistItem[] = []
): string {
  const customQuestions = getCustomReadingQuestions(checklist);
  const customHeaders = customQuestions.map((cq) =>
    cq.code ? `${cq.code}: ${cq.title}` : cq.title
  );
  const headerLine = [...SHEET_HEADERS, ...customHeaders]
    .map(escapeCsvCell)
    .join(',');
  const rows = papers.map((p) =>
    [
      p.assigned_person,
      p.title,
      p.paper_link,
      p.pdf_status,
      p.research_gap,
      p.used_dataset,
      p.summary_repo,
      p.remarks,
      p.q1,
      p.q2,
      p.q3,
      p.q4,
      p.q5,
      p.q6,
      p.q7,
      p.q8,
      p.q9,
      ...customQuestions.map((cq) => p.custom_answers?.[cq.id] ?? ''),
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headerLine, ...rows].join('\r\n');
}

export function exportPapersToMarkdown(
  workspaceName: string,
  papers: Paper[],
  checklist: ChecklistItem[] = []
): string {
  const customQuestions = getCustomReadingQuestions(checklist);
  const lines: string[] = [
    `# ${workspaceName} — Literature Review Export`,
    '',
    `Total papers: ${papers.length}`,
    '',
  ];

  papers.forEach((p, idx) => {
    lines.push(`## ${idx + 1}. ${p.title}`);
    lines.push('');
    lines.push(`- **Assigned Person:** ${p.assigned_person || '—'}`);
    lines.push(`- **Reading Status:** ${p.reading_status}`);
    lines.push(`- **PDF Accessibility:** ${p.pdf_status}`);
    lines.push(`- **Paper Link:** ${p.paper_link || '—'}`);
    lines.push(`- **Used Dataset:** ${p.used_dataset || '—'}`);
    lines.push(`- **Summary Repo:** ${p.summary_repo || '—'}`);
    lines.push(
      `- **Lackings / Research Gap:** ${p.research_gap || '—'}`
    );
    if (p.remarks) {
      lines.push(`- **Remarks:** ${p.remarks}`);
    }
    lines.push('');
    Q_FIELDS.forEach(({ key, code, label }) => {
      const val = p[key];
      if (val && val.trim()) {
        lines.push(`### ${code}. ${label}`);
        lines.push(val.trim());
        lines.push('');
      }
    });
    customQuestions.forEach((cq) => {
      const val = p.custom_answers?.[cq.id];
      if (val && val.trim()) {
        const heading = cq.code ? `${cq.code}. ${cq.title}` : cq.title;
        lines.push(`### ${heading}`);
        lines.push(val.trim());
        lines.push('');
      }
    });
    lines.push('---');
    lines.push('');
  });

  return lines.join('\n');
}

export function parseDelimitedTable(text: string): string[][] {
  const firstLine = text.split(/\r?\n/)[0] ?? '';
  const delimiter =
    firstLine.split('\t').length > firstLine.split(',').length ? '\t' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.length > 0));
}

export type ImportedPaperPayload = Omit<
  Paper,
  | 'id'
  | 'workspace_id'
  | 'dataset_id'
  | 'checklist_checked'
  | 'custom_answers'
  | 'created_by'
  | 'created_by_name'
  | 'updated_by'
  | 'updated_by_name'
  | 'created_at'
  | 'updated_at'
>;

export function mapRowsToPapers(rows: string[][]): ImportedPaperPayload[] {
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.toLowerCase());
  const hasHeader =
    header.some((h) => h.includes('paper title') || h === 'title') ||
    header.some((h) => h === 'q1');

  const dataRows = hasHeader ? rows.slice(1) : rows;

  const findCol = (patterns: string[], fallbackIndex: number) => {
    if (!hasHeader) return fallbackIndex;
    const idx = header.findIndex((h) => patterns.some((p) => h.includes(p)));
    return idx >= 0 ? idx : fallbackIndex;
  };

  const cPerson = findCol(['assigned', 'person'], 0);
  const cTitle = findCol(['paper title', 'title'], 1);
  const cLink = findCol(['paper link', 'link', 'url'], 2);
  const cPdf = findCol(['pdf', 'accessibility'], 3);
  const cGap = findCol(['lacking', 'gap'], 4);
  const cDataset = findCol(['dataset'], 5);
  const cRepo = findCol(['repository', 'summary'], 6);
  const cRemarks = findCol(['remark', 'comment'], 7);
  const qCols = Array.from({ length: 9 }, (_, i) =>
    hasHeader
      ? header.findIndex((h) => h === `q${i + 1}` || h.startsWith(`q${i + 1}.`))
      : 8 + i
  );

  const get = (r: string[], idx: number) =>
    idx >= 0 && idx < r.length ? r[idx] || '' : '';

  return dataRows
    .map((r) => ({
      assigned_person: get(r, cPerson),
      title: get(r, cTitle),
      paper_link: get(r, cLink) || null,
      pdf_status: get(r, cPdf) || 'Pending',
      reading_status: 'To Read' as const,
      research_gap: get(r, cGap) || null,
      used_dataset: get(r, cDataset) || null,
      summary_repo: get(r, cRepo) || null,
      remarks: get(r, cRemarks) || null,
      q1: get(r, qCols[0]) || null,
      q2: get(r, qCols[1]) || null,
      q3: get(r, qCols[2]) || null,
      q4: get(r, qCols[3]) || null,
      q5: get(r, qCols[4]) || null,
      q6: get(r, qCols[5]) || null,
      q7: get(r, qCols[6]) || null,
      q8: get(r, qCols[7]) || null,
      q9: get(r, qCols[8]) || null,
    }))
    .filter((p) => p.title.trim().length > 0);
}
