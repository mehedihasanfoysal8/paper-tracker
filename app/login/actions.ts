'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function login(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) {
    redirect('/login?error=' + encodeURIComponent('Email and password are required.'));
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect('/login?error=' + encodeURIComponent(error.message));
  }

  revalidatePath('/', 'layout');
  redirect('/');
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  const fullName = String(formData.get('full_name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || password.length < 6) {
    redirect(
      '/login?mode=signup&error=' +
        encodeURIComponent('Enter a valid email and a password of at least 6 characters.')
    );
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName || email.split('@')[0],
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase().includes('rate limit')
      ? 'Email rate limit exceeded on Supabase built-in SMTP. Disable "Confirm email" in Supabase Auth > Providers > Email or configure custom SMTP.'
      : error.message;
    redirect('/login?mode=signup&error=' + encodeURIComponent(msg));
  }

  if (!data.session) {
    redirect(
      '/login?notice=' +
        encodeURIComponent(
          'Account created. Check your email to confirm your address, then sign in.'
        )
    );
  }

  revalidatePath('/', 'layout');
  redirect('/');
}
