import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { login, signup } from './actions';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in or register for Paper Tracker to manage personal and team literature review workspaces.',
};

async function LoginForm({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const isSignup = params.mode === 'signup';

  return (
      <div className="w-full max-w-sm border border-[var(--border)] rounded-xl bg-[var(--bg)] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)] dark:shadow-none">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
            >
              ← Back to Open Template
            </Link>
            <span className="w-6 h-6 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 inline-flex items-center justify-center font-heading text-[10px] font-bold">
              PT
            </span>
          </div>
        <h1 className="mt-3 text-xl font-semibold tracking-tight">
          {isSignup ? 'Create an account' : 'Sign in to Paper Tracker'}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          {isSignup
            ? 'Get your own personal workspace and create or join teams.'
            : 'Access your personal and team literature review workspaces.'}
        </p>
      </div>

      {params.error && (
        <div className="mb-4 rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          {params.error}
        </div>
      )}

      {params.notice && (
        <div className="mb-4 rounded border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          {params.notice}
        </div>
      )}

      <GoogleSignInButton />

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-[11px] uppercase tracking-wide text-[var(--fg-muted)]">
          or
        </span>
        <div className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <form className="space-y-4">
        {isSignup && (
          <div>
            <label
              htmlFor="full_name"
              className="block text-xs font-medium text-[var(--fg-muted)] mb-1"
            >
              Full Name
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              placeholder="Enter your full name"
              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="block text-xs font-medium text-[var(--fg-muted)] mb-1"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="Enter your email address"
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-medium text-[var(--fg-muted)] mb-1"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            placeholder="Enter your password (min. 6 characters)"
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
          />
        </div>

        <button
          formAction={isSignup ? signup : login}
          className="w-full rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 py-2 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          {isSignup ? 'Create Account' : 'Sign In'}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-[var(--border)] text-center text-xs text-[var(--fg-muted)]">
        {isSignup ? (
          <>
            Already have an account?{' '}
            <Link href="/login" className="text-[var(--fg)] underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{' '}
            <Link
              href="/login?mode=signup"
              className="text-[var(--fg)] underline"
            >
              Create an account
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; error?: string; notice?: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[var(--bg-canvas)] text-[var(--fg)]">
      <Suspense
        fallback={
          <div className="text-xs text-[var(--fg-muted)]">Loading...</div>
        }
      >
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
