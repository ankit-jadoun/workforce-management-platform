'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { authRequest, AuthApiError } from '@/services/auth-api';
import type { AuthRole, AuthUser } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AuthField } from './auth-field';

type Account = AuthUser & { invited: boolean; createdAt: string };
const roleLabels: Record<AuthRole, string> = {
  super_admin: 'Super Admin', hr_manager: 'HR Manager',
  team_manager: 'Team Manager', employee: 'Employee',
};

export function AccessPanel({ actor }: { actor: AuthUser }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const roleOptions: AuthRole[] = actor.role === 'super_admin'
    ? ['super_admin', 'hr_manager', 'team_manager', 'employee']
    : ['team_manager', 'employee'];

  const loadAccounts = useCallback(async () => {
    try {
      const result = await authRequest<{ users: Account[] }>('/auth/users', { method: 'GET' });
      setAccounts(result.users);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load accounts.');
    }
  }, []);

  useEffect(() => {
    let current = true;
    authRequest<{ users: Account[] }>('/auth/users', { method: 'GET' })
      .then((result) => { if (current) setAccounts(result.users); })
      .catch((reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : 'Could not load accounts.');
      });
    return () => { current = false; };
  }, []);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      await authRequest('/auth/invitations', {
        method: 'POST', body: {
          fullName: values.get('fullName'), email: values.get('email'), role: values.get('role'),
        },
      });
      form.reset();
      setMessage('Invitation sent. In local development, the link appears in the server terminal.');
      await loadAccounts();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send this invitation.');
    } finally { setBusy(false); }
  }

  async function changeStatus(account: Account) {
    setError('');
    try {
      await authRequest(`/auth/users/${account.id}/status`, {
        method: 'PATCH', body: { isActive: !account.isActive },
      });
      await loadAccounts();
    } catch (reason) {
      setError(reason instanceof AuthApiError ? reason.message : 'Could not update this account.');
    }
  }

  async function resend(account: Account) {
    setError('');
    try {
      await authRequest(`/auth/invitations/${account.id}/resend`, { method: 'POST' });
      setMessage('Invitation sent again.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not resend this invitation.');
    }
  }

  return (
    <section className="workspace-panel" aria-labelledby="access-title">
      <div className="panel-heading"><div><span className="panel-kicker">ADMIN ACCESS</span><h2 id="access-title">People and invitations</h2></div></div>
      <form className="access-form" onSubmit={invite}>
        <AuthField label="Full name" name="fullName" minLength={2} maxLength={80} />
        <AuthField label="Work email" name="email" type="email" />
        <label className="auth-field" htmlFor="invite-role"><span>Workspace role</span>
          <select id="invite-role" name="role" defaultValue="employee">
            {roleOptions.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
          </select>
        </label>
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send invitation'}</button>
      </form>
      {error && <AuthAlert kind="error">{error}</AuthAlert>}
      {message && <AuthAlert kind="success">{message}</AuthAlert>}
      <div className="account-list">
        {accounts.map((account) => (
          <article className="account-row" key={account.id}>
            <div className="account-avatar">{account.fullName.charAt(0).toUpperCase()}</div>
            <div className="account-info"><strong>{account.fullName}</strong><span>{account.email}</span></div>
            <span className="role-pill">{roleLabels[account.role]}</span>
            {account.invited ? <button className="row-action" onClick={() => void resend(account)}>Resend invite</button> : (
              <button className="row-action" disabled={!account.emailVerifiedAt || account.id === actor.id}
                onClick={() => void changeStatus(account)}>{account.isActive ? 'Deactivate' : 'Activate'}</button>
            )}
          </article>
        ))}
        {!accounts.length && <p className="list-empty">No accounts yet.</p>}
      </div>
    </section>
  );
}
