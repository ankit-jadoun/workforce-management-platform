'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { authRequest } from '@/services/auth-api';
import { useAuth } from './auth-provider';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';

type Session = { id: string; device: string; lastUsedAt: string; expiresAt: string; current: boolean };

export function SecurityPanel() {
  const { logout } = useAuth();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      const result = await authRequest<{ sessions: Session[] }>('/auth/sessions', { method: 'GET' });
      setSessions(result.sessions);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load sessions.');
    }
  }, []);

  useEffect(() => {
    let current = true;
    authRequest<{ sessions: Session[] }>('/auth/sessions', { method: 'GET' })
      .then((result) => { if (current) setSessions(result.sessions); })
      .catch((reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : 'Could not load sessions.');
      });
    return () => { current = false; };
  }, []);

  async function sendVerificationCode(currentPassword: string) {
    if (!currentPassword) { setError('Enter your current password first.'); return; }
    setError(''); setMessage(''); setPasswordBusy(true);
    try {
      const result = await authRequest<{ message: string }>('/auth/password/change-code', {
        method: 'POST', body: { currentPassword },
      });
      setCodeSent(true);
      setMessage(result.message + ' The code expires in 10 minutes.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send a verification code.');
    } finally { setPasswordBusy(false); }
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('');
    const values = new FormData(event.currentTarget);
    const currentPassword = String(values.get('currentPassword') ?? '');
    const password = String(values.get('password') ?? '');
    if (password !== values.get('confirmPassword')) { setError('Those passwords do not match.'); return; }
    if (!codeSent) {
      await sendVerificationCode(currentPassword);
      return;
    }
    const code = String(values.get('verificationCode') ?? '').trim();
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your email.'); return; }

    setPasswordBusy(true);
    try {
      await authRequest('/auth/password', {
        method: 'PATCH', body: { currentPassword, password, code },
      });
      setMessage('Password changed. Sign in again with your new password.');
      await logout();
      router.replace('/login');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not change your password.');
    } finally { setPasswordBusy(false); }
  }

  async function resendVerificationCode() {
    const form = formRef.current;
    if (!form) return;
    const values = new FormData(form);
    await sendVerificationCode(String(values.get('currentPassword') ?? ''));
  }
  async function revoke(id: string) {
    try {
      await authRequest(`/auth/sessions/${id}`, { method: 'DELETE' });
      await loadSessions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not revoke this session.');
    }
  }

  return (
    <section className="workspace-panel security-panel" aria-labelledby="security-title">
      <div className="panel-heading"><div><span className="panel-kicker">ACCOUNT SECURITY</span><h2 id="security-title">Password and sessions</h2></div></div>
      <form ref={formRef} className="auth-form" onSubmit={changePassword}>
        <AuthField label="Current password" name="currentPassword" type="password" autoComplete="current-password" />
        <AuthField label="New password · at least 12 characters" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
        <AuthField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} />
        {codeSent && <AuthField label="Email verification code · 6 digits" name="verificationCode" autoComplete="one-time-code" inputMode="numeric" minLength={6} maxLength={6} />}
        <button className="auth-secondary" type="submit" disabled={passwordBusy}>
          {passwordBusy ? (codeSent ? 'Changing password…' : 'Sending code…') : (codeSent ? 'Verify code and change password' : 'Send verification code')}
        </button>
        {codeSent && <button className="auth-secondary" type="button" onClick={() => void resendVerificationCode()} disabled={passwordBusy}>Send a new code</button>}
      </form>
      {error && <AuthAlert kind="error">{error}</AuthAlert>}
      {message && <AuthAlert kind="success">{message}</AuthAlert>}
      <div className="session-list">
        <h3>Active sessions</h3>
        {sessions.map((session) => (
          <article className="session-row" key={session.id}>
            <div><strong>{session.device || 'Unknown device'}</strong><span>Last active {new Date(session.lastUsedAt).toLocaleString()}</span></div>
            {session.current ? <span className="current-session">This device</span> : (
              <button className="row-action" onClick={() => void revoke(session.id)}>Revoke</button>
            )}
          </article>
        ))}
        {!sessions.length && <p className="list-empty">No active sessions found.</p>}
      </div>
    </section>
  );
}
