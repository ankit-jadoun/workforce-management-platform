'use client';

import { useState, type FormEvent } from 'react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { createInterview, type Interviewer } from '@/services/recruitment-api';

export function InterviewForm({ applicationId, interviewers, onCreated }: { applicationId: string; interviewers: Interviewer[]; onCreated: () => void }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const values = new FormData(form);
    setBusy(true); setError('');
    try {
      await createInterview(applicationId, { scheduledAt: values.get('scheduledAt'), type: values.get('type'), interviewerId: values.get('interviewerId') || undefined });
      form.reset(); onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not schedule this interview.'); }
    finally { setBusy(false); }
  }
  return <form className="recruitment-interview-form" onSubmit={(event) => void submit(event)}>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <label><span>Date & time</span><input name="scheduledAt" type="datetime-local" required /></label>
    <label><span>Format</span><select name="type"><option value="video">Video</option><option value="phone">Phone</option><option value="in_person">In person</option></select></label>
    <label><span>Interviewer</span><select name="interviewerId"><option value="">Unassigned</option>{interviewers.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}</select></label>
    <button className="employee-secondary-button" type="submit" disabled={busy}>{busy ? 'Scheduling…' : 'Schedule interview'}</button>
  </form>;
}
