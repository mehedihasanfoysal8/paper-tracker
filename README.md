# Paper Tracker — Literature Review Workspace

A minimal, dark/light-mode **Next.js + Tailwind CSS + Supabase** web application for researchers and teams to organize literature reviews, track structured `Q1–Q9` (+ custom) paper summaries, manage datasets, search 24 academic libraries, and chat with AI using their own API keys.

**Live App:** [paper-tracker-dun.vercel.app](https://paper-tracker-dun.vercel.app)

---

## Key Features

### 1. Personal, Team & Open Template Workspaces
- **Personal Workspace:** Automatically created on sign-up via a Supabase Postgres trigger (`on_auth_user_created`) with all default checklist items preloaded.
- **Team Workspaces:** Create shared team spaces with an 8-character invite code, regenerate/rotate invite codes, and manage member roles (`owner`, `editor`, `viewer`).
- **Open Literature Review Template:** Publicly viewable read-only starter workspace seeded with 4 example papers, datasets, and the 17-item review checklist. Signed-in users can clone it into their Personal or Team workspace in one click.

### 2. Paper Tracker (`Q1–Q9` & Custom Questions)
- **Structured Fields:** Tracks `Assigned Person's Name` (auto-populated dropdown of workspace members), `Paper Title`, `Paper Link`, `PDF Accessibility Status` (9 realistic academic presets), `Reading Status` (`To Read`, `Reading`, `Reviewed`), `Used Dataset`, `Lackings / Research Gap`, `Summary Repo`, `Remarks`, `Q1`–`Q9`, plus any custom `Reading Questions` added in the Checklist tab (`custom_answers` JSONB).
- **Table & Editorial Cards Views:** Switch between dense table and 2-column card layouts on desktop, with dedicated mobile cards on phones.
- **Search, Filters & Comparison:** Instant `/` keyboard shortcut for search, filters by assignee/status/dataset, inline reading status updates, and **Side-by-Side Comparison** for up to 3 papers.
- **Resizable Paper Drawer:** Drag the left edge of the paper detail drawer to resize width (or toggle expand/reset), close via backdrop click or `Esc`, copy a single paper's summary as Markdown, toggle per-paper writing checklist progress, and view `Added by` / `Last updated by` attribution.

### 3. Datasets & Fixed Reading Checklist
- **Datasets Tab:** Manage dataset names, links, and remarks, see linked paper counts, and click any dataset to filter matching papers.
- **Protected Predefined Checklist:** The 17 standard items (`C1–C8` summary considerations and `Q1–Q9` reading questions) are automatically seeded into every new workspace (`is_predefined = true`) and protected at the Postgres RLS level from editing or deletion. Editors can add and remove custom workspace items (`is_predefined = false`), and any custom `Reading Questions` automatically render as input fields in the Add/Edit Paper form.

### 4. Immutable Audit Log & Creator Controls
- **Automatic Postgres Triggers:** Records `created`, `updated` (with changed field list), `deleted`, `joined`, `left`, and `role_changed` events across papers, datasets, custom checklist items, members, and workspaces in `public.audit_logs`.
- **Filtering & Export:** Filter logs by user, item type, action, or search query, and download logs via **Save CSV**.
- **Creator-Only Deletion:** Both Personal and Team workspace creators (`workspaces.owner_id = auth.uid()`) can delete individual log entries or **Clear All** logs—enforced by Postgres RLS so teammates cannot alter or delete history.

### 5. Workspace-Scoped BYOK AI Chat (`/ask` & `/api-guide`)
- **Dedicated `/ask` Route & Inline Drawer Tab:** Full-page streaming AI chat interface with a persistent bottom input bar, multi-turn conversation memory, Markdown + GFM rendering (`react-markdown`, `remark-gfm`), thinking indicator, and optional single-paper context filter (while keeping the main navbar accessible).
- **Strict Workspace Isolation:** `/api/ai/ask` verifies authentication and workspace membership on the server via Supabase RLS, pulling papers, custom answers, and datasets exclusively from the active Personal or Team workspace. Disabled on the public Open Template.
- **Database-Stored Personal API Keys:** User keys (`user_ai_settings`) are stored per-account with strict owner-only RLS (`auth.uid() = user_id`), masked in UI previews, and support **Google Gemini** (`gemini-3.5-flash-lite`, etc.), **OpenAI**, **Anthropic Claude**, **OpenRouter**, and **Custom OpenAI-Compatible** endpoints (Groq, DeepSeek, Ollama).
- **API Key Guide (`/api-guide`):** Step-by-step instructions and direct links to generate API keys for every supported provider.

### 6. Academic Paper Search Launcher (`/search-paper`)
- **24 Scholarly Libraries:** Search across **Google Scholar**, **ACM Digital Library**, **IEEE Xplore**, **arXiv**, **Semantic Scholar**, **ScienceDirect**, **SpringerLink**, **Nature Portfolio**, **Wiley**, **Taylor & Francis**, **Oxford Academic**, **SAGE**, **DBLP**, **ACL Anthology**, **OpenReview**, **Hugging Face Papers**, **OpenAlex**, **CORE**, **DOAJ**, **Zenodo**, **SSRN**, **PubMed**, **Europe PMC**, and **ERIC**.
- **Smart Controls:** Defaults to Google Scholar to avoid browser multi-tab pop-up blocks, shows total/selected/category counts, supports Exact Phrase and From Year filters, saves preferences and recent queries locally, and provides direct fallback links if pop-ups are blocked.

### 7. Authentication, Import/Export & UI Polish
- **Auth:** Email/Password and Google OAuth (`/auth/callback`) with navbar avatar fallback (Google profile photo → name initial → user icon + email hover tooltip).
- **Import & Export:** Paste or upload Google Sheets CSV/TSV files to bulk-import papers, and export filtered papers to CSV or Markdown.
- **Design & Accessibility:** Crisp Light & Dark mode (`Inter` for body text, `Source Code Pro` for headings and code) and full mobile responsiveness across every route.

---

## App Routes

| Route | Purpose |
| --- | --- |
| `/` | Main workspace (`Papers`, `Datasets`, `Checklist`, `Audit Log`, `Workspaces & Team`) |
| `/ask` | Full-page workspace-scoped streaming AI chat |
| `/search-paper` | Multi-library academic paper search launcher (24 sources) |
| `/api-guide` | Step-by-step guide to obtain personal AI API keys |
| `/login` | Sign in / Register (Email + Password & Google OAuth) |
| `/api/ai/ask` | Server-side RLS-scoped streaming AI endpoint |
| `/api/ai/settings` | Per-user masked API key & model settings endpoint |
| `/auth/callback` | Supabase OAuth PKCE callback route |
| `/auth/confirm` | Email OTP verification route |
| `/auth/signout` | Sign-out handler |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + `@fontsource/inter` + `@fontsource/source-code-pro` + `lucide-react`
- **Database & Auth:** Supabase Postgres, Row Level Security (RLS), Auth (`@supabase/ssr`, `@supabase/supabase-js`)
- **Markdown Streaming:** `react-markdown` + `remark-gfm`

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure your Supabase project URL and publishable key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Verify lint and production build:
   ```bash
   npm run lint
   npm run build
   ```

---

## Author

**Md. Mehedi Hasan Foysal** — Full-Stack Developer & AI/ML Enthusiast

- GitHub: [github.com/mehedihasanfoysal8](https://github.com/mehedihasanfoysal8)
- LinkedIn: [linkedin.com/in/mehedihasanfoysal8](https://www.linkedin.com/in/mehedihasanfoysal8/)
- Facebook: [facebook.com/mehedihasanfoysal8](https://www.facebook.com/mehedihasanfoysal8/)
