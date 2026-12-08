'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';
import { AuthPageFrame } from './auth-page-frame';
import { useAuth } from './auth-provider';

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const { login, ready, user } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const destination = nextPath?.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard';

  useEffect(() => { if (ready && user) router.replace(destination); }, [ready, user, destination, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const values = new FormData(event.currentTarget);
    try {
      await login(String(values.get('email')), String(values.get('password')));
      router.replace(destination);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageFrame eyebrow="WELCOME BACK" title="Sign in to your workspace" description="Use your work email and password to continue.">
      <form className="auth-form" onSubmit={submit}>
        <AuthField label="Work email" name="email" type="email" autoComplete="username" />
        <AuthField label="Password" name="password" type="password" autoComplete="current-password" />
        {error && <AuthAlert kind="error">{error}</AuthAlert>}
        <button className="auth-submit" type="submit" disabled={submitting || !ready}>{submitting ? 'Signing in…' : ready ? 'Sign in' : 'Checking session…'}</button>
        <div className="auth-links"><Link href="/forgot-password">Forgot password?</Link><span>Invited by your team? Set up your account from the invite email.</span></div>
      </form>
    </AuthPageFrame>
  );
}
