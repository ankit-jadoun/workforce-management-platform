'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, UserPlus, UserRound } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { updateApplication, type Interviewer, type RecruitmentApplication } from '@/services/recruitment-api';
import { EmployeeConversionForm } from './employee-conversion-form';
import { InterviewForm } from './interview-form';
import { InterviewCard } from './interview-card';

const statuses = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'] as const;

export function ApplicationCard({ application, interviewers, onChanged }: { application: RecruitmentApplication; interviewers: Interviewer[]; onChanged: () => void }) {
  const [status, setStatus] = useState(application.status); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [conversionOpen, setConversionOpen] = useState(false);
  async function saveStatus() {
    setBusy(true); setError('');
    try { await updateApplication(application.id, { status }); onChanged(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update application stage.'); }
    finally { setBusy(false); }
  }
  const candidate = application.candidate;
  return <article className="recruitment-application-card">
    <div className="recruitment-candidate-heading"><span className="recruitment-candidate-avatar"><UserRound size={16} /></span><div><h3>{candidate?.fullName ?? 'Candidate record unavailable'}</h3>
      <p>{candidate?.email ?? ''}{candidate?.phone ? ` · ${candidate.phone}` : ''}</p></div>
      <label className={`recruitment-stage stage-${status}`}><span>Stage</span><select value={status} onChange={(event) => setStatus(event.target.value as RecruitmentApplication['status'])}>{statuses.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
      {status !== application.status && <button className="recruitment-save-button" onClick={() => void saveStatus()} disabled={busy}>{busy ? 'Saving…' : 'Move'}</button>}
    </div>
    <div className="recruitment-application-meta"><span>{application.job?.title ?? 'Unassigned role'}</span><span>{application.source || 'Direct'}</span><span>Added {new Date(application.createdAt).toLocaleDateString()}</span></div>
    {application.notes && <p className="recruitment-notes">{application.notes}</p>}
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {application.status === 'hired' && !application.employeeProfile && candidate && <button type="button" className="recruitment-convert-button" onClick={() => setConversionOpen(true)}>
      <UserPlus size={14} /> Create Employee Profile
    </button>}
    {application.employeeProfile && <Link className="recruitment-created-profile" href={`/employees/${application.employeeProfile.id}`}>
      <UserRound size={14} /> Employee profile · {application.employeeProfile.employeeId}
    </Link>}
    <details className="recruitment-interviews"><summary>Interviews <span>{application.interviews.length}</span><ChevronDown size={14} /></summary>
      {application.interviews.map((item) => <InterviewCard key={item.id} interview={item} onChanged={onChanged} />)}
      {!['hired', 'rejected', 'withdrawn'].includes(status) && <InterviewForm applicationId={application.id} interviewers={interviewers} onCreated={onChanged} />}
    </details>
    {conversionOpen && <EmployeeConversionForm application={application} onCancel={() => setConversionOpen(false)} onCreated={() => { setConversionOpen(false); onChanged(); }} />}
  </article>;
}
