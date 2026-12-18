# Paper Tracker — Literature Review Workspace

A minimal, dark/light-mode **Next.js + Tailwind CSS + Supabase** web application for tracking research papers, structured `Q1–Q9` (+ custom) reading summaries, datasets, checklists, and team audit logs.

## Features

- **Personal & Team Workspaces:** Automatic personal workspace on sign-up, plus team workspaces with 8-character invite codes and role-based access (`owner`, `editor`, `viewer`).
- **Open Template Mode:** Publicly viewable template workspace with sample papers, datasets, and checklist items that signed-in users can clone.
- **Structured Reading Summaries:** Built-in `Q1–Q9` prompts plus custom `Reading Questions` added via the Checklist tab, side-by-side paper comparison, and resizable detail drawer.
- **Datasets & Fixed Checklist:** Relational dataset tracking and non-deletable predefined checklist items (`C1–C8`, `Q1–Q9`) with support for custom additions.
- **Immutable Audit Log:** Postgres-triggered activity history tracking who added, updated, or removed papers, datasets, checklist items, and team members.
- **CSV / TSV Import & Export:** Round-trip compatible with Google Sheets, plus Markdown literature review export.
- **BYOK AI Q&A:** Optional browser-local (`localStorage`) API key support for OpenAI, Google Gemini, Anthropic, OpenRouter, or custom OpenAI-compatible endpoints.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your Supabase URL and publishable key:
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
