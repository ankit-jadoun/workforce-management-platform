'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Award, Target } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { getMyEmployee } from '@/services/employee-api';
import { getPerformance, type PerformanceData } from '@/services/performance-api';
import { PerformanceGoalCard } from './performance-goal-card';
import { PerformanceGoalForm } from './performance-goal-form';
import { PerformanceReviewCard } from './performance-review-card';
import { PerformanceReviewForm } from './performance-review-form';

export function PerformanceScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<PerformanceData | null>(null);
  const [selfEmployeeId, setSelfEmployeeId] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const refresh = useCallback(() => setReload((value) => value + 1), []);

  useEffect(() => {
    if (!user) return;
    let current = true;
    getPerformance().then((result) => { if (current) { setData(result); setError(''); } })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load performance records.'); });
    return () => { current = false; };
  }, [user, reload]);

  useEffect(() => {
    if (!user) return;
    let current = true;
    getMyEmployee().then((result) => { if (current) setSelfEmployeeId(result.employee.id); }).catch(() => undefined);
    return () => { current = false; };
  }, [user]);

  const goals = useMemo(() => data?.goals ?? [], [data]);
  const reviews = data?.reviews ?? [];
  const kpiCount = useMemo(() => goals.reduce((total, goal) => total + goal.kpis.length, 0), [goals]);
  if (!user) return null;
  const canAssign = ['super_admin', 'hr_manager', 'team_manager'].includes(user.role);
  const hasOwnProfile = Boolean(selfEmployeeId);

  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Performance">
    <section className="employee-page-heading"><div><span className="dashboard-eyebrow"><i /> GROWTH & IMPACT</span><h1>Performance</h1><p>Goals, measurable progress, and thoughtful feedback.</p></div></section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <div className="performance-stat-grid">
      <article><span className="performance-stat-icon"><Target size={16} /></span><small>ACTIVE GOALS</small><strong>{goals.filter((goal) => !['completed', 'paused'].includes(goal.status)).length}</strong></article>
      <article><span className="performance-stat-icon"><Activity size={16} /></span><small>KPIs TRACKED</small><strong>{kpiCount}</strong></article>
      <article><span className="performance-stat-icon"><Award size={16} /></span><small>REVIEWS AWAITING FEEDBACK</small><strong>{reviews.filter((review) => review.status === 'self_submitted').length}</strong></article>
    </div>
    {hasOwnProfile && <PerformanceReviewForm key={`self-review-${reload}`} onSubmitted={refresh} />}
    {(hasOwnProfile || canAssign) && data && <PerformanceGoalForm employees={data.employees} selfEmployeeId={selfEmployeeId}
      canAssign={canAssign} onCreated={refresh} />}
    <section className="performance-panel">
      <div className="performance-section-heading"><div><span className="panel-kicker">OUTCOMES</span><h2>Goals & KPIs</h2></div><span>{goals.length} goals</span></div>
      {goals.length ? <div className="performance-goal-grid">{goals.map((goal) => <PerformanceGoalCard key={`${goal.id}-${reload}`} goal={goal} onChanged={refresh} />)}</div>
        : <p className="employee-detail-empty">No goals yet. Add a clear outcome and a way to measure progress.</p>}
    </section>
    <section className="performance-panel">
      <div className="performance-section-heading"><div><span className="panel-kicker">CHECK-INS</span><h2>Performance reviews</h2></div><span>{reviews.length} reviews</span></div>
      {reviews.length ? <div className="performance-review-list">{reviews.map((review) => <PerformanceReviewCard key={review.id} review={review} onChanged={refresh} />)}</div>
        : <p className="employee-detail-empty">Self-reviews and manager feedback will appear here.</p>}
    </section>
  </DashboardShell>;
}
