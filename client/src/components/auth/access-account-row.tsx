import { RefreshCw, ShieldOff } from 'lucide-react';
import type { Account } from './access-types';
import { invitationStatusLabels, roleLabels } from './access-types';

type Props = {
  account: Account;
  actorId: string;
  busy: boolean;
  onGenerate: (account: Account) => void;
  onRevoke: (account: Account) => void;
  onToggle: (account: Account) => void;
};

function expiryLabel(value: string | null, expired: boolean) {
  if (!value) return '';
  return `${expired ? 'Link expired' : 'Link expires'} ${new Date(value).toLocaleString()}`;
}

export function AccessAccountRow({ account, actorId, busy, onGenerate, onRevoke, onToggle }: Props) {
  const status = account.invitationStatus;
  return <article className="account-row">
    <div className="account-avatar">{account.fullName.charAt(0).toUpperCase()}</div>
    <div className="account-info"><strong>{account.fullName}</strong><span>{account.email}</span></div>
    <span className="role-pill">{roleLabels[account.role]}</span>
    <div className="account-invitation-state">
      <span className={`invitation-status status-${status}`}>{invitationStatusLabels[status]}</span>
      {['pending', 'expired'].includes(status) && <small>{expiryLabel(account.invitationExpiresAt, status === 'expired')}</small>}
      {status === 'accepted' && <small>{account.isActive ? 'Workspace access enabled' : 'Workspace access disabled'}</small>}
    </div>
    <div className="account-actions">
      {status !== 'accepted' ? <>
        <button className="row-action" type="button" disabled={busy} onClick={() => onGenerate(account)}><RefreshCw size={13} />Generate verification link</button>
        {status === 'pending' && <button className="row-action" type="button" disabled={busy} onClick={() => onRevoke(account)}><ShieldOff size={13} />Revoke</button>}
      </> : <>
        <button className="row-action" type="button" disabled={busy || account.id === actorId}
          onClick={() => onToggle(account)}>{account.isActive ? 'Deactivate' : 'Activate'}</button>
      </>}
    </div>
  </article>;
}
