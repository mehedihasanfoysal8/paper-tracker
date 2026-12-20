export type SourceCategory =
  | 'General & Publishers'
  | 'CS & AI'
  | 'Open Access & Preprints'
  | 'Biomedical & Social';

export interface PaperSource {
  id: string;
  name: string;
  domain: string;
  category: SourceCategory;
  description: string;
  buildUrl: (query: string, yearFrom?: string) => string;
}

export const DEFAULT_SOURCE_IDS = ['scholar'];

export const PAPER_SOURCES: PaperSource[] = [
  {
    id: 'scholar',
    name: 'Google Scholar',
    domain: 'scholar.google.com',
    category: 'General & Publishers',
    description: 'Broadest scholarly index across journals, theses, and books.',
    buildUrl: (q, year) => {
      const params = new URLSearchParams({ q });
      if (year) params.set('as_ylo', year);
      return `https://scholar.google.com/scholar?${params.toString()}`;
    },
  },
  {
    id: 'acm',
    name: 'ACM Digital Library',
    domain: 'dl.acm.org',
    category: 'CS & AI',
    description: 'Premier computing, HCI, systems, and AI conference papers.',
    buildUrl: (q, year) => {
      const params = new URLSearchParams({ AllField: q });
      if (year) params.set('AfterYear', year);
      return `https://dl.acm.org/action/doSearch?${params.toString()}`;
    },
  },
  {
    id: 'ieee',
    name: 'IEEE Xplore',
    domain: 'ieeexplore.ieee.org',
    category: 'CS & AI',
    description: 'IEEE journals, transactions, and engineering proceedings.',
    buildUrl: (q) =>
      `https://ieeexplore.ieee.org/search/searchresult.jsp?newsearch=true&queryText=${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'arxiv',
    name: 'arXiv',
    domain: 'arxiv.org',
    category: 'Open Access & Preprints',
    description: 'Open-access preprints for AI/ML, CS, physics, and math.',
    buildUrl: (q) =>
      `https://arxiv.org/search/?query=${encodeURIComponent(
        q
      )}&searchtype=all&source=header`,
  },
  {
    id: 'semantic',
    name: 'Semantic Scholar',
    domain: 'semanticscholar.org',
    category: 'General & Publishers',
    description: 'AI-powered academic search with citation graphs & TLDRs.',
    buildUrl: (q) =>
      `https://www.semanticscholar.org/search?q=${encodeURIComponent(
        q
      )}&sort=relevance`,
  },
  {
    id: 'sciencedirect',
    name: 'ScienceDirect (Elsevier)',
    domain: 'sciencedirect.com',
    category: 'General & Publishers',
    description: 'Peer-reviewed scientific, technical, and medical journals.',
    buildUrl: (q) =>
      `https://www.sciencedirect.com/search?qs=${encodeURIComponent(q)}`,
  },
  {
    id: 'springer',
    name: 'SpringerLink',
    domain: 'link.springer.com',
    category: 'General & Publishers',
    description: 'Springer journals, LNCS conference volumes, and books.',
    buildUrl: (q) =>
      `https://link.springer.com/search?query=${encodeURIComponent(q)}`,
  },
  {
    id: 'nature',
    name: 'Nature Portfolio',
    domain: 'nature.com',
    category: 'General & Publishers',
    description: 'High-impact research across Nature and partner journals.',
    buildUrl: (q) =>
      `https://www.nature.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'wiley',
    name: 'Wiley Online Library',
    domain: 'onlinelibrary.wiley.com',
    category: 'General & Publishers',
    description: 'Multidisciplinary peer-reviewed journals and reference works.',
    buildUrl: (q) =>
      `https://onlinelibrary.wiley.com/action/doSearch?AllField=${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'tandfonline',
    name: 'Taylor & Francis Online',
    domain: 'tandfonline.com',
    category: 'General & Publishers',
    description: 'Science, engineering, humanities, and social science journals.',
    buildUrl: (q) =>
      `https://www.tandfonline.com/action/doSearch?AllField=${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'oxford',
    name: 'Oxford Academic',
    domain: 'academic.oup.com',
    category: 'General & Publishers',
    description: 'Oxford University Press journals across all research fields.',
    buildUrl: (q) =>
      `https://academic.oup.com/journals/search-results?q=${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'sage',
    name: 'SAGE Journals',
    domain: 'journals.sagepub.com',
    category: 'General & Publishers',
    description: 'Peer-reviewed journals in health, social sciences, and tech.',
    buildUrl: (q) =>
      `https://journals.sagepub.com/action/doSearch?AllField=${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'dblp',
    name: 'DBLP',
    domain: 'dblp.org',
    category: 'CS & AI',
    description: 'Computer science bibliography indexing top CS venues.',
    buildUrl: (q) =>
      `https://dblp.org/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'acl',
    name: 'ACL Anthology',
    domain: 'aclanthology.org',
    category: 'CS & AI',
    description: 'Open-access NLP & computational linguistics (ACL, EMNLP, NAACL).',
    buildUrl: (q) =>
      `https://aclanthology.org/search/?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'openreview',
    name: 'OpenReview',
    domain: 'openreview.net',
    category: 'CS & AI',
    description: 'ICLR, NeurIPS, ICML submissions, reviews, and camera-readies.',
    buildUrl: (q) =>
      `https://openreview.net/search?term=${encodeURIComponent(q)}`,
  },
  {
    id: 'huggingface',
    name: 'Hugging Face Papers',
    domain: 'huggingface.co/papers',
    category: 'CS & AI',
    description: 'Curated daily AI/ML papers with community discussion & models.',
    buildUrl: (q) =>
      `https://huggingface.co/papers?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'openalex',
    name: 'OpenAlex',
    domain: 'openalex.org',
    category: 'Open Access & Preprints',
    description: 'Open catalog of global scholarly works, authors, and venues.',
    buildUrl: (q) =>
      `https://openalex.org/works?page=1&filter=default.search:${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'core',
    name: 'CORE',
    domain: 'core.ac.uk',
    category: 'Open Access & Preprints',
    description: 'World aggregator of open-access research paper PDFs.',
    buildUrl: (q) =>
      `https://core.ac.uk/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'doaj',
    name: 'DOAJ',
    domain: 'doaj.org',
    category: 'Open Access & Preprints',
    description: 'Directory of peer-reviewed open-access journals worldwide.',
    buildUrl: (q) =>
      `https://doaj.org/search/articles?source=${encodeURIComponent(
        JSON.stringify({ query: { query_string: { query: q } } })
      )}`,
  },
  {
    id: 'zenodo',
    name: 'Zenodo',
    domain: 'zenodo.org',
    category: 'Open Access & Preprints',
    description: 'CERN open repository for papers, datasets, and research code.',
    buildUrl: (q) =>
      `https://zenodo.org/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'ssrn',
    name: 'SSRN',
    domain: 'papers.ssrn.com',
    category: 'Open Access & Preprints',
    description: 'Preprints across AI policy, economics, law, and applied sciences.',
    buildUrl: (q) =>
      `https://papers.ssrn.com/sol3/results.cfm?txtKeywords=${encodeURIComponent(
        q
      )}`,
  },
  {
    id: 'pubmed',
    name: 'PubMed',
    domain: 'pubmed.ncbi.nlm.nih.gov',
    category: 'Biomedical & Social',
    description: 'Biomedical, clinical, and life-sciences literature from NCBI.',
    buildUrl: (q) =>
      `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(q)}`,
  },
  {
    id: 'europepmc',
    name: 'Europe PMC',
    domain: 'europepmc.org',
    category: 'Biomedical & Social',
    description: 'Open full-text biomedical articles, preprints, and clinical trials.',
    buildUrl: (q) =>
      `https://europepmc.org/search?query=${encodeURIComponent(q)}`,
  },
  {
    id: 'eric',
    name: 'ERIC',
    domain: 'eric.ed.gov',
    category: 'Biomedical & Social',
    description: 'Education, pedagogy, and learning-science research database.',
    buildUrl: (q) =>
      `https://eric.ed.gov/?q=${encodeURIComponent(q)}`,
  },
];
