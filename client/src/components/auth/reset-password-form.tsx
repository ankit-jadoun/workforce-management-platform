'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { authRequest } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';
import { AuthPageFrame } from './auth-page-frame';

export function ResetPasswordForm({ token }: { token: string }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const values = new FormData(event.currentTarget);
    const password = String(values.get('password'));
    if (password !== values.get('confirmPassword')) {
      setError('Those passwords do not match.'); setBusy(false); return;
    }
    try {
      const result = await authRequest<{ message: string }>('/auth/password/reset', {
        method: 'POST', body: { token, password },
      });
      setMessage(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This reset link could not be used.');
    } finally { setBusy(false); }
  }

  return (
    <AuthPageFrame eyebrow="ACCOUNT RECOVERY" title="Choose a new password" description="Your reset link works once and expires after one hour.">
      {!token ? <AuthAlert kind="error">This reset link is missing its token.</AuthAlert> : (
        <form className="auth-form" onSubmit={submit}>
          <AuthField label="New password · at least 12 characters" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
          <AuthField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
          {error && <AuthAlert kind="error">{error}</AuthAlert>}
          {message && <AuthAlert kind="success">{message}</AuthAlert>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Set new password'}</button>
        </form>
      )}
      <div className="auth-links"><Link href="/login">Back to sign in</Link></div>
    </AuthPageFrame>
  );
}
