'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { authRequest } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AuthPageFrame } from './auth-page-frame';

export function VerifyEmailAction({ token, children }: { token: string; children?: ReactNode }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true); setError('');
    try {
      const result = await authRequest<{ message: string }>('/auth/email/verify', {
        method: 'POST', body: { token },
      });
      setMessage(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This link could not be verified.');
    } finally { setBusy(false); }
  }

  return (
    <AuthPageFrame eyebrow="EMAIL VERIFICATION" title="Confirm your work email" description="Verify your address to activate your account and sign in.">
      {!token ? <AuthAlert kind="error">This verification link is missing its token.</AuthAlert> : (
        <button className="auth-submit" type="button" onClick={verify} disabled={busy || Boolean(message)}>
          {busy ? 'Verifying…' : 'Verify email'}
        </button>
      )}
      {error && <AuthAlert kind="error">{error}</AuthAlert>}
      {message && <AuthAlert kind="success">{message}</AuthAlert>}
      {message && <div className="auth-links"><Link href="/login">Go to sign in</Link></div>}
      {children}
    </AuthPageFrame>
  );
}
