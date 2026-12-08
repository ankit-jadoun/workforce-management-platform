'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, BriefcaseBusiness, UsersRound } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { roleAllowsEmployeeManagement } from '@/services/employee-api';
import { getRecruitment, type ApplicationStatus, type RecruitmentData } from '@/services/recruitment-api';
import { ApplicationCard } from './application-card';
import { ApplicationForm } from './application-form';
import { JobOpeningCard } from './job-opening-card';
import { JobOpeningForm } from './job-opening-form';

const pipelineStages: Array<'all' | ApplicationStatus> = ['all', 'applied', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'];

export function RecruitmentScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<RecruitmentData | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState<'all' | ApplicationStatus>('all');
  const [reload, setReload] = useState(0);
  const refresh = useCallback(() => setReload((value) => value + 1), []);
  const canManage = user ? roleAllowsEmployeeManagement(user.role) : false;

  useEffect(() => {
    if (!user || !canManage) return;
    let current = true;
    getRecruitment().then((result) => { if (current) { setData(result); setError(''); } })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load recruitment data.'); });
    return () => { current = false; };
  }, [user, canManage, reload]);

  if (!user) return null;
  const jobs = data?.jobs ?? [];
  const applications = data?.applications ?? [];
  const filtered = applications.filter((item) => stage === 'all' || item.status === stage);
  const candidates = new Set(applications.map((item) => item.candidate?.id).filter(Boolean)).size;
  const openRoles = jobs.filter((job) => job.status === 'open').length;
  const scheduled = applications.flatMap((item) => item.interviews).filter((item) => item.status === 'scheduled').length;

  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Recruitment">
    <section className="employee-page-heading"><div><span className="dashboard-eyebrow"><i /> TALENT PIPELINE</span><h1>Recruitment</h1><p>Open roles, candidate progress, and interview plans.</p></div></section>
    {!canManage && <AuthAlert kind="error">Recruitment records are available to HR Managers and Super Admins.</AuthAlert>}
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {canManage && <>
      <div className="recruitment-stat-grid">
        <article><span><BriefcaseBusiness size={16} /></span><small>OPEN ROLES</small><strong>{openRoles}</strong></article>
        <article><span><UsersRound size={16} /></span><small>CANDIDATES</small><strong>{candidates}</strong></article>
        <article><span><CalendarClock size={16} /></span><small>SCHEDULED INTERVIEWS</small><strong>{scheduled}</strong></article>
      </div>
      <JobOpeningForm onCreated={refresh} />
      <ApplicationForm jobs={jobs} onCreated={refresh} />
      <section className="recruitment-panel">
        <div className="recruitment-section-heading"><div><span className="panel-kicker">ROLE TRACKER</span><h2>Job openings</h2></div><span>{jobs.length} roles</span></div>
        {jobs.length ? <div className="recruitment-job-grid">{jobs.map((job) => <JobOpeningCard key={job.id} job={job}
          applicationCount={applications.filter((item) => item.job?.id === job.id).length} onChanged={refresh} />)}</div>
          : <p className="employee-detail-empty">No roles yet. Publish an opening to begin building your pipeline.</p>}
      </section>
      <section className="recruitment-panel">
        <div className="recruitment-section-heading"><div><span className="panel-kicker">CANDIDATE JOURNEY</span><h2>Applications</h2></div><span>{applications.length} records</span></div>
        <div className="recruitment-pipeline-filter" role="group" aria-label="Filter applications by stage">{pipelineStages.map((item) => <button type="button" key={item} className={stage === item ? 'active' : ''} onClick={() => setStage(item)}>{item.replaceAll('_', ' ')}</button>)}</div>
        {filtered.length ? <div className="recruitment-application-list">{filtered.map((item) => <ApplicationCard key={item.id} application={item} interviewers={data?.interviewers ?? []} onChanged={refresh} />)}</div>
          : <p className="employee-detail-empty">No applications in this stage yet.</p>}
      </section>
    </>}
  </DashboardShell>;
}
