'use client';

import { useState, type FormEvent } from 'react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { createJob } from '@/services/recruitment-api';

export function JobOpeningForm({ onCreated }: { onCreated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const values = new FormData(form);
    setBusy(true); setError('');
    try {
      await createJob({ title: values.get('title'), department: values.get('department'), location: values.get('location'),
        employmentType: values.get('employmentType'), description: values.get('description'), headcount: Number(values.get('headcount')),
        closingDate: values.get('closingDate') || undefined });
      form.reset(); onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not open this role.'); }
    finally { setBusy(false); }
  }
  return <section className="recruitment-panel">
    <div className="recruitment-section-heading"><div><span className="panel-kicker">BUILD YOUR TEAM</span><h2>Open a role</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form className="recruitment-form" onSubmit={(event) => void submit(event)}>
      <label><span>Job title</span><input name="title" minLength={3} maxLength={120} placeholder="e.g. Product Designer" required /></label>
      <label><span>Department</span><input name="department" maxLength={80} placeholder="Design" /></label>
      <label><span>Location</span><input name="location" maxLength={100} placeholder="Bengaluru or remote" /></label>
      <label><span>Employment type</span><select name="employmentType"><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="contract">Contract</option><option value="intern">Intern</option></select></label>
      <label><span>Headcount</span><input name="headcount" type="number" min="1" max="100" defaultValue="1" required /></label>
      <label><span>Closing date</span><input name="closingDate" type="date" /></label>
      <label className="recruitment-wide"><span>Description</span><textarea name="description" maxLength={3000} placeholder="Role responsibilities and requirements" /></label>
      <div className="recruitment-wide recruitment-form-actions"><button className="dashboard-primary-link" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Publish opening'}</button></div>
    </form>
  </section>;
}
