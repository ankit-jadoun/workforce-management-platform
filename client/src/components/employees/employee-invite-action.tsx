'use client';

import { useState } from 'react';
import { MailPlus } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { authRequest } from '@/services/auth-api';

export function EmployeeInviteAction({ fullName, email, onSent }: { fullName: string; email: string; onSent: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function invite() {
    setBusy(true); setError('');
    try {
      await authRequest('/auth/invitations', { method: 'POST', body: { fullName, email, role: 'employee' } });
      onSent();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not send the invitation.'); }
    finally { setBusy(false); }
  }

  return <div className="employee-invite-action">
    <button className="employee-secondary-button" onClick={() => void invite()} disabled={busy}><MailPlus size={14} />{busy ? 'Sending…' : 'Invite to workspace'}</button>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
  </div>;
}
