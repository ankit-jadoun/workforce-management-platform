'use client';

import { useState, type FormEvent } from 'react';
import { authRequest } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';

export function ResendVerificationForm() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    const email = new FormData(event.currentTarget).get('email');
    try {
      const result = await authRequest<{ message: string }>('/auth/email/resend-verification', {
        method: 'POST', body: { email },
      });
      setMessage(result.message);
    } catch {
      setMessage('If an account is waiting for verification, a link will be sent.');
    } finally { setBusy(false); }
  }

  return (
    <form className="auth-form auth-resend-form" onSubmit={submit}>
      <h2>Need another verification link?</h2>
      <AuthField label="Work email" name="email" type="email" autoComplete="email" />
      {message && <AuthAlert kind="success">{message}</AuthAlert>}
      <button className="auth-secondary" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Resend verification'}</button>
    </form>
  );
}
