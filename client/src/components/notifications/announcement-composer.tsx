'use client';

import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import type { AuthRole } from '@/services/auth-api';
import { publishAnnouncement } from '@/services/notification-api';

const roles: { value: AuthRole; label: string }[] = [
  { value: 'super_admin', label: 'Super Admins' }, { value: 'hr_manager', label: 'HR Managers' },
  { value: 'team_manager', label: 'Team Managers' }, { value: 'employee', label: 'Employees' },
];

export function AnnouncementComposer({ onPublished }: { onPublished: () => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<AuthRole[]>(['employee']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function toggle(role: AuthRole) {
    setAudience((current) => current.includes(role) ? current.filter((item) => item !== role) : [...current, role]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setSuccess('');
    try {
      const result = await publishAnnouncement({ title, body, audience });
      setTitle(''); setBody(''); setSuccess(`Announcement published to ${result.recipients} workspace accounts.`);
      onPublished();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not publish announcement.'); }
    finally { setBusy(false); }
  }

  return <form className="announcement-composer" onSubmit={(event) => void submit(event)}>
    <header><span className="notification-kicker">SHARE AN UPDATE</span><h2>New announcement</h2>
      <p>Choose who should see this message in their workspace.</p></header>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {success && <p className="announcement-success" role="status">{success}</p>}
    <label>Title<input required minLength={3} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A clear, helpful headline" /></label>
    <label>Message<textarea required minLength={5} maxLength={4000} rows={5} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write the details for your team…" /></label>
    <fieldset><legend>Audience</legend>{roles.map((role) => <label key={role.value}>
      <input type="checkbox" checked={audience.includes(role.value)} onChange={() => toggle(role.value)} />{role.label}
    </label>)}</fieldset>
    {!audience.length && <p className="notification-inline-error">Choose at least one role.</p>}
    <button className="notification-primary" type="submit" disabled={busy || !audience.length}><Send size={14} />{busy ? 'Publishing…' : 'Publish announcement'}</button>
  </form>;
}
