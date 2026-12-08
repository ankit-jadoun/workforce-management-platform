'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { getEmployee, getManagerOptions, type Employee, type ManagerOption } from '@/services/employee-api';
import { EmployeeProfileForm } from './employee-profile-form';

export function EmployeeEditorScreen({ employeeId }: { employeeId?: string }) {
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | undefined>();
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    const tasks = [getManagerOptions().then((result) => { if (current) setManagers(result.managers); })];
    if (employeeId) tasks.push(getEmployee(employeeId).then((result) => { if (current) setEmployee(result.employee); }));
    Promise.all(tasks).catch((reason: unknown) => {
      if (current) setError(reason instanceof Error ? reason.message : 'Could not load this employee.');
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [employeeId]);

  if (!user) return null;
  const title = employeeId ? 'Edit employee profile' : 'Add an employee';
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle={employeeId ? 'Edit employee' : 'Add employee'}>
    <section className="employee-page-heading">
      <div><Link href={employeeId ? `/employees/${employeeId}` : '/employees'}><ArrowLeft size={14} /> Employees</Link>
        <h1>{title}</h1><p>Keep the people details that help your team work well together.</p></div>
    </section>
    {error ? <AuthAlert kind="error">{error}</AuthAlert>
      : loading ? <div className="dashboard-loading" role="status">Loading employee details…</div>
        : <EmployeeProfileForm employee={employee} managers={managers} />}
  </DashboardShell>;
}
