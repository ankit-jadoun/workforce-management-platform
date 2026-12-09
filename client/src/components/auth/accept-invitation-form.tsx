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
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get('email') ?? '');
    const password = String(values.get('password'));
    if (password !== values.get('confirmPassword')) {
      setError('Those passwords do not match.'); setBusy(false); return;
    }
    try {
      const result = await authRequest<{ message: string }>('/auth/invitations/accept', {
        method: 'POST', body: { token, email, password },
      });
      setMessage(result.message);
      form.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This invitation could not be accepted.');
    } finally { setBusy(false); }
  }

  return (
    <AuthPageFrame eyebrow="TEAM INVITATION" title="Verify and create your account" description="Enter the invited email and create a password. The email must match this link's account.">
      {!token ? <AuthAlert kind="error">This invitation link is missing its token.</AuthAlert> : (
        <form className="auth-form" onSubmit={submit}>
        <AuthField label="Invited work email" name="email" type="email" autoComplete="email" />
          <AuthField label="Password · at least 12 characters" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} revealable />
          <AuthField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} revealable />
          {error && <AuthAlert kind="error">{error}</AuthAlert>}
          {message && <AuthAlert kind="success">{message}</AuthAlert>}
          <button className="auth-submit" type="submit" disabled={busy || Boolean(message)}>{busy ? 'Verifying…' : 'Verify and create account'}</button>
          {message && <div className="auth-links"><Link href="/login">Sign in now</Link></div>}
        </form>
      )}
      <div className="auth-links auth-invitation-footer"><Link href="/login">Already have an account?</Link></div>
    </AuthPageFrame>
  );
}
