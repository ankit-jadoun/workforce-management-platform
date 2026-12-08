'use client';

import { useState, type FormEvent } from 'react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { createApplication, type RecruitmentJob } from '@/services/recruitment-api';

export function ApplicationForm({ jobs, onCreated }: { jobs: RecruitmentJob[]; onCreated: () => void }) {
  const openJobs = jobs.filter((job) => job.status === 'open');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const values = new FormData(form);
    setBusy(true); setError('');
    try {
      await createApplication({ jobId: values.get('jobId'), source: values.get('source'), notes: values.get('notes'),
        candidate: { fullName: values.get('fullName'), email: values.get('email'), phone: values.get('phone') } });
      form.reset(); onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not add this application.'); }
    finally { setBusy(false); }
  }
  return <section className="recruitment-panel">
    <div className="recruitment-section-heading"><div><span className="panel-kicker">CANDIDATE PIPELINE</span><h2>Add an application</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {!openJobs.length ? <p className="recruitment-empty-inline">Open a role before adding a candidate.</p> : <form className="recruitment-form" onSubmit={(event) => void submit(event)}>
      <label><span>Open role</span><select name="jobId" required>{openJobs.map((job) => <option value={job.id} key={job.id}>{job.title}</option>)}</select></label>
      <label><span>Candidate name</span><input name="fullName" minLength={2} maxLength={100} required /></label>
      <label><span>Email</span><input name="email" type="email" maxLength={254} required /></label>
      <label><span>Phone</span><input name="phone" maxLength={30} /></label>
      <label><span>Source</span><input name="source" maxLength={80} defaultValue="Direct" placeholder="Referral, careers page…" /></label>
      <label><span>Recruiter notes</span><input name="notes" maxLength={1500} placeholder="Optional context" /></label>
      <div className="recruitment-wide recruitment-form-actions"><button className="dashboard-primary-link" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Add to pipeline'}</button></div>
    </form>}
  </section>;
}
