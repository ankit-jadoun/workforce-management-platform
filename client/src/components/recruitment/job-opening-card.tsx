'use client';

import { useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { updateJob, type RecruitmentJob } from '@/services/recruitment-api';

export function JobOpeningCard({ job, applicationCount, onChanged }: { job: RecruitmentJob; applicationCount: number; onChanged: () => void }) {
  const [status, setStatus] = useState(job.status); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function save() {
    setBusy(true); setError('');
    try { await updateJob(job.id, { status }); onChanged(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this opening.'); }
    finally { setBusy(false); }
  }
  return <article className="recruitment-job-card">
    <div className="recruitment-job-icon"><BriefcaseBusiness size={16} /></div>
    <div className="recruitment-job-content"><span className="panel-kicker">{job.department || 'OPEN ROLE'} · {job.employmentType.replace('_', ' ')}</span><h3>{job.title}</h3>
      <p>{[job.location, `${applicationCount} ${applicationCount === 1 ? 'candidate' : 'candidates'}`, `${job.headcount} position${job.headcount === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}</p></div>
    <label className={`recruitment-job-status status-${status}`}><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as RecruitmentJob['status'])}>{['open', 'paused', 'closed'].map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
    {status !== job.status && <button className="recruitment-save-button" type="button" onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>}
    {error && <p className="performance-inline-error">{error}</p>}
  </article>;
}
