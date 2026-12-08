'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { authRequest } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';
import { AuthPageFrame } from './auth-page-frame';

export function ForgotPasswordForm() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    const email = new FormData(event.currentTarget).get('email');
    try {
      const result = await authRequest<{ message: string }>('/auth/password/forgot', {
        method: 'POST', body: { email },
      });
      setMessage(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to submit this request.');
    } finally { setBusy(false); }
  }

  return (
    <AuthPageFrame eyebrow="ACCOUNT RECOVERY" title="Reset your password" description="Enter your work email. If an account matches, we’ll send a one-time reset link.">
      <form className="auth-form" onSubmit={submit}>
        <AuthField label="Work email" name="email" type="email" autoComplete="email" />
        {error && <AuthAlert kind="error">{error}</AuthAlert>}
        {message && <AuthAlert kind="success">{message}</AuthAlert>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <div className="auth-links"><Link href="/login">Back to sign in</Link></div>
      </form>
    </AuthPageFrame>
  );
}
