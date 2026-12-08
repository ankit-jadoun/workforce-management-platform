'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BriefcaseBusiness, UserCheck, UsersRound } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { getDepartment, type DepartmentDetails } from '@/services/department-api';
import { DepartmentSettingsPanel } from './department-settings-panel';
import { DesignationPanel } from './designation-panel';
import { EmployeeAssignmentPanel } from './employee-assignment-panel';

export function DepartmentDetailScreen({ departmentId }: { departmentId: string }) {
  const { user } = useAuth();
  const [details, setDetails] = useState<DepartmentDetails | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    getDepartment(departmentId).then((result) => { if (current) setDetails(result); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load department details.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [departmentId]);

  if (!user) return null;
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Department">
    <section className="department-page-heading"><div><Link href="/departments"><ArrowLeft size={14} /> Departments</Link>
      <span className="dashboard-eyebrow"><i /> TEAM PROFILE</span><h1>{details?.department.name ?? 'Department'}</h1>
      <p>Keep team structure and employee assignments in sync.</p></div></section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {loading ? <div className="dashboard-loading" role="status">Loading department…</div> : details && <>
      <section className="department-metrics" aria-label="Department statistics">
        <article><span><UsersRound size={15} /> People</span><strong>{details.stats.employeeCount}</strong></article>
        <article><span><UserCheck size={15} /> Active</span><strong>{details.stats.activeCount}</strong></article>
        <article><span><BriefcaseBusiness size={15} /> Designations</span><strong>{details.stats.designationCount}</strong></article>
        <article><span>On leave</span><strong>{details.stats.onLeaveCount}</strong></article>
      </section>
      <div className="department-detail-grid">
        <DepartmentSettingsPanel details={details} onSaved={setDetails} />
        <DesignationPanel details={details} onSaved={setDetails} />
      </div>
      <EmployeeAssignmentPanel details={details} onSaved={setDetails} />
    </>}
  </DashboardShell>;
}
