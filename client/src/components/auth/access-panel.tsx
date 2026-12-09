'use client';

import { useCallback, useEffect, useState } from 'react';
import { authRequest, type AuthRole, type AuthUser } from '@/services/auth-api';
import { AuthAlert } from './auth-alert';
import { AccessAccountRow } from './access-account-row';
import { AccessInviteForm } from './access-invite-form';
import { AccessLinkPanel, type ShareLink } from './access-link-panel';
import type { Account, InvitationInput } from './access-types';

export function AccessPanel({ actor }: { actor: AuthUser }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [link, setLink] = useState<ShareLink | null>(null);
  const [copied, setCopied] = useState(false);
  const roleOptions: AuthRole[] = actor.role === 'super_admin'
    ? ['super_admin', 'hr_manager', 'team_manager', 'employee'] : ['team_manager', 'employee'];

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

  function showLink(url: string, expiresAt: string, recipientEmail?: string) {
    setLink({ url, expiresAt });
    setCopied(false);
    setError('');
    setMessage(`A verification link for ${recipientEmail ?? 'this account'} is ready. The user must enter that same email and create a password.`);
  }

  async function createInvitation(input: InvitationInput): Promise<boolean> {
    setBusyAction('create'); setError(''); setMessage('');
    try {
      const result = await authRequest<{ invitationLink: string; invitationExpiresAt: string }>('/auth/invitations', {
        method: 'POST', body: input,
      });
      showLink(result.invitationLink, result.invitationExpiresAt, input.email);
      await loadAccounts();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not generate this invitation.');
      return false;
    } finally { setBusyAction(''); }
  }

  async function generateInvitation(account: Account) {
    setBusyAction(account.id); setError(''); setMessage('');
    try {
      const result = await authRequest<{ invitationLink: string; invitationExpiresAt: string }>(`/auth/invitations/${account.id}/link`, { method: 'POST' });
      showLink(result.invitationLink, result.invitationExpiresAt, account.email);
      await loadAccounts();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not generate this invitation.'); }
    finally { setBusyAction(''); }
  }

  async function revoke(account: Account) {
    setBusyAction(account.id); setError(''); setMessage('');
    try {
      await authRequest(`/auth/invitations/${account.id}`, { method: 'DELETE' });
      setMessage('Invitation revoked. Its link can no longer be used.');
      await loadAccounts();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not revoke this invitation.'); }
    finally { setBusyAction(''); }
  }

  async function changeStatus(account: Account) {
    setBusyAction(account.id); setError(''); setMessage('');
    try {
      await authRequest(`/auth/users/${account.id}/status`, { method: 'PATCH', body: { isActive: !account.isActive } });
      await loadAccounts();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this account.'); }
    finally { setBusyAction(''); }
  }

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true); setMessage('Link copied. You can share it through WhatsApp, SMS, or another channel.'); setError('');
    } catch {
      setCopied(false); setError('Clipboard access is unavailable. Select the link above and copy it manually.');
    }
  }

  return <section className="workspace-panel" aria-labelledby="access-title">
    <div className="panel-heading"><div><span className="panel-kicker">ADMIN ACCESS</span><h2 id="access-title">People and invitations</h2></div></div>
    <AccessInviteForm roles={roleOptions} busy={busyAction === 'create'} onGenerate={createInvitation} />
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {message && <AuthAlert kind="success">{message}</AuthAlert>}
    {link && <AccessLinkPanel link={link} copied={copied} onCopy={() => void copyLink()} />}
    <div className="account-list">
      {accounts.map((account) => <AccessAccountRow key={account.id} account={account} actorId={actor.id}
        busy={busyAction === account.id} onGenerate={(item) => void generateInvitation(item)}
        onRevoke={(item) => void revoke(item)}
        onToggle={(item) => void changeStatus(item)} />)}
      {!accounts.length && <p className="list-empty">No accounts yet.</p>}
    </div>
  </section>;
}
