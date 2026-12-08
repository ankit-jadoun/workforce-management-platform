'use client';

import { useEffect, useState } from 'react';
import { Activity, CalendarDays, CheckCircle2, MailCheck, UserRound, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { loadDashboard, type DashboardData } from '@/services/dashboard-api';
import { ActivityChart } from './activity-chart';
import { ActivityFeed } from './activity-feed';
import { DashboardShell } from './dashboard-shell';
import { RoleBreakdown } from './role-breakdown';
import { StatCard } from './stat-card';

function memberSince(date: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date(date));
}

function DashboardBody({ data }: { data: DashboardData }) {
  const adminView = data.globalView;
  const firstName = data.user.fullName.split(' ')[0];
  const title = data.user.role === 'super_admin' ? 'Your organization, in sync.'
    : data.user.role === 'hr_manager' ? 'People operations, at a glance.'
      : data.user.role === 'team_manager' ? 'Your team, at a glance.' : 'Your workspace, at a glance.';

  return (
    <>
      <section className="dashboard-welcome">
        <div><span className="dashboard-eyebrow"><i /> YOUR WORKSPACE</span><h1>Welcome back, {firstName}.</h1><p>{title}</p></div>
        {adminView ? <Link className="dashboard-primary-link" href="/workspace"><UsersRound size={16} /> Manage people</Link>
          : <span className="welcome-date"><CalendarDays size={15} /> Member since {memberSince(data.user.createdAt)}</span>}
      </section>

      <section className="dashboard-stats" aria-label="Workspace statistics">
        {adminView ? <>
          <StatCard label="People in workspace" value={data.stats.total} note="Across all workspace roles" icon={UsersRound} tone="indigo" />
          <StatCard label="Active accounts" value={data.stats.active} note="Ready to access the workspace" icon={CheckCircle2} tone="mint" />
          <StatCard label="Email verified" value={data.stats.verified} note="Verified team accounts" icon={MailCheck} tone="coral" />
          <StatCard label="Pending invitations" value={data.stats.invited} note="Waiting to be accepted" icon={Activity} tone="blue" />
        </> : <>
          {data.user.role === 'team_manager' && <StatCard label="Direct reports" value={data.teamAssigned ?? 0} note="People currently on your team" icon={UsersRound} tone="indigo" />}
          <StatCard label="Account status" value="Active" note="Your access is up to date" icon={CheckCircle2} tone="mint" />
          <StatCard label="Email status" value="Verified" note={data.user.email} icon={MailCheck} tone="coral" />
          <StatCard label="Active sessions" value={data.sessions} note="Devices signed in to your account" icon={UserRound} tone="blue" />
          {data.user.role !== 'team_manager' && <StatCard label="Workspace member since" value={memberSince(data.user.createdAt)} note="Your account start date" icon={CalendarDays} tone="indigo" />}
        </>}
      </section>

      <section className={`dashboard-insights${adminView ? ' organization-view' : ''}`}>
        <ActivityChart points={data.trend} />
        {adminView ? <RoleBreakdown roles={data.roles} /> : <PersonalAccessCard data={data} />}
      </section>
      <ActivityFeed activities={data.activities} />
    </>
  );
}

function PersonalAccessCard({ data }: { data: DashboardData }) {
  const roleName = data.user.role === 'team_manager' ? 'Team Manager' : 'Employee';
  return (
    <section className="dashboard-panel access-summary" aria-labelledby="access-summary-title">
      <div className="dashboard-panel-heading"><div><span className="panel-kicker">YOUR ACCESS</span><h2 id="access-summary-title">Workspace profile</h2></div></div>
      <div className="profile-summary-avatar">{data.user.fullName.charAt(0).toUpperCase()}</div>
      <strong className="profile-summary-name">{data.user.fullName}</strong>
      <span className="profile-summary-email">{data.user.email}</span>
      <span className="profile-summary-role">{roleName}</span>
      <p>Your workspace activity and account security stay in one place.</p>
      <Link href="/workspace">Review account settings <span aria-hidden="true">→</span></Link>
    </section>
  );
}

export function DashboardScreen() {
  const { user, ready } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!ready || !user) return;
    let current = true;
    loadDashboard().then((result) => { if (current) setData(result); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load your dashboard.'); });
    return () => { current = false; };
  }, [ready, user, retry]);

  if (!user) return null;
  return <DashboardShell name={user.fullName} role={user.role}>
    {error ? <div className="dashboard-load-error"><AuthAlert kind="error">{error}</AuthAlert><button type="button" onClick={() => { setError(''); setRetry((value) => value + 1); }}>Try again</button></div>
      : data ? <DashboardBody data={data} /> : <div className="dashboard-loading" role="status">Preparing your workspace overview…</div>}
  </DashboardShell>;
}
