'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { authRequest } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';
import { AuthPageFrame } from './auth-page-frame';

export function AcceptInvitationForm({ token }: { token: string }) {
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
      const result = await authRequest<{ message: string }>('/auth/invitations/accept', {
        method: 'POST', body: { token, password },
      });
      setMessage(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This invitation could not be accepted.');
    } finally { setBusy(false); }
  }

  return (
    <AuthPageFrame eyebrow="TEAM INVITATION" title="Create your account" description="Set a strong password, then verify your work email to activate your account.">
      {!token ? <AuthAlert kind="error">This invitation link is missing its token.</AuthAlert> : (
        <form className="auth-form" onSubmit={submit}>
          <AuthField label="Password · at least 12 characters" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
          <AuthField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
          {error && <AuthAlert kind="error">{error}</AuthAlert>}
          {message && <AuthAlert kind="success">{message}</AuthAlert>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Setting up…' : 'Create account'}</button>
        </form>
      )}
      <div className="auth-links auth-invitation-footer"><Link href="/login">Already have an account?</Link></div>
    </AuthPageFrame>
  );
}
