import type { Metadata } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/source-code-pro/500.css';
import '@fontsource/source-code-pro/600.css';
import '@fontsource/source-code-pro/700.css';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';

export const metadata: Metadata = {
  metadataBase: new URL('https://paper-tracker-dun.vercel.app'),
  title: {
    default: 'Paper Tracker — Literature Review Workspace',
    template: '%s | Paper Tracker',
  },
  description:
    'Collaborative and personal research paper tracker with structured Q1–Q9 summaries, linked datasets, fixed reading checklists, immutable audit logs, 24-library paper search, and workspace-scoped BYOK AI chat.',
  keywords: [
    'Paper Tracker',
    'Literature Review',
    'Research Paper Tracker',
    'Academic Reading Checklist',
    'BYOK AI Research Assistant',
  ],
  authors: [
    {
      name: 'Md. Mehedi Hasan Foysal',
      url: 'https://github.com/mehedihasanfoysal8',
    },
  ],
  openGraph: {
    title: 'Paper Tracker — Literature Review Workspace',
    description:
      'Organize research papers, Q1–Q9 reading summaries, datasets, team audit logs, and workspace-scoped AI Q&A in one minimal workspace.',
    url: 'https://paper-tracker-dun.vercel.app',
    siteName: 'Paper Tracker',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Paper Tracker — Literature Review Workspace',
    description:
      'Minimal personal and team literature review tracker with Q1–Q9 summaries, datasets, audit logs, and BYOK AI.',
  },
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('pt-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-[var(--bg)] text-[var(--fg)]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
