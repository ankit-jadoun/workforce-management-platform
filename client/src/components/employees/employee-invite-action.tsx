'use client';

import { useState } from 'react';
import { Check, Copy, Link2, MailPlus } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { authRequest } from '@/services/auth-api';

type InvitationLink = { invitationLink: string; invitationExpiresAt: string };

export function EmployeeInviteAction({ fullName, email, departmentId, onSent }: {
  fullName: string; email: string; departmentId?: string | null; onSent: () => void;
}) {
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<InvitationLink | null>(null);
  const [copied, setCopied] = useState(false);

  async function invite() {
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await authRequest<InvitationLink>('/auth/invitations', {
        method: 'POST', body: { fullName, email, role: 'employee', departmentId: departmentId ?? undefined },
      });
      setLink(result);
      setMessage('Invitation link generated. Copy and share it with the employee.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not generate the invitation link.'); }
    finally { setBusy(false); }
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.invitationLink);
      setCopied(true); setError(''); setMessage('Link copied. You can share it through WhatsApp, SMS, or another channel.');
    } catch { setError('Clipboard access is unavailable. Select the link and copy it manually.'); }
  }

  return <div className="employee-invite-action">
    {!link && <button className="employee-secondary-button" type="button" onClick={() => void invite()} disabled={busy}>
      <MailPlus size={14} />{busy ? 'Generating link…' : 'Generate invitation link'}
    </button>}
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {message && <AuthAlert kind="success">{message}</AuthAlert>}
    {link && <div className="employee-invite-link">
      <div><Link2 size={14} /><span>Expires {new Date(link.invitationExpiresAt).toLocaleString()}</span></div>
      <input aria-label="Invitation link" value={link.invitationLink} readOnly onFocus={(event) => event.currentTarget.select()} />
      <button className="employee-secondary-button" type="button" onClick={() => void copy()}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy link'}</button>
      <button className="employee-secondary-button" type="button" onClick={onSent}>Done</button>
    </div>}
  </div>;
}
