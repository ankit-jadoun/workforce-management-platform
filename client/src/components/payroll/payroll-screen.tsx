'use client';

import { useEffect, useState } from 'react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { getMyPayroll, getPayrollRuns, getPayrollStructures, type MyPayroll, type PayrollEmployee, type PayrollRunSummary } from '@/services/payroll-api';
import { PayrollEmployeeView } from './payroll-employee-view';
import { PayrollRunPanel } from './payroll-run-panel';
import { SalaryStructurePanel } from './salary-structure-panel';

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function PayrollScreen() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth);
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [runs, setRuns] = useState<PayrollRunSummary[]>([]);
  const [myPayroll, setMyPayroll] = useState<MyPayroll | null>(null);
  const [error, setError] = useState('');
  const [loadedKey, setLoadedKey] = useState('');
  const [refresh, setRefresh] = useState(0);
  const admin = user?.role === 'super_admin' || user?.role === 'hr_manager';
  const loadKey = `${user?.id ?? 'guest'}:${refresh}`;
  const loading = loadedKey !== loadKey;

  useEffect(() => {
    if (!user) return;
    let current = true;
    if (admin) {
      Promise.allSettled([getPayrollStructures(), getPayrollRuns()]).then(([employeeResult, runResult]) => {
        if (!current) return;
        const failures: string[] = [];
        if (employeeResult.status === 'fulfilled') setEmployees(employeeResult.value.employees);
        else failures.push(employeeResult.reason instanceof Error ? employeeResult.reason.message : 'Could not load employees.');
        if (runResult.status === 'fulfilled') setRuns(runResult.value.runs);
        else failures.push(runResult.reason instanceof Error ? runResult.reason.message : 'Could not load payroll history.');
        setError(failures[0] ?? '');
      }).finally(() => { if (current) setLoadedKey(loadKey); });
    } else {
      getMyPayroll().then((payroll) => { if (current) { setMyPayroll(payroll); setError(''); } })
        .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : 'Could not load your salary information.'); })
        .finally(() => { if (current) setLoadedKey(loadKey); });
    }
    return () => { current = false; };
  }, [user, admin, refresh, loadKey]);

  if (!user) return null;
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Payroll">
    <section className="payroll-page-heading"><div><span className="dashboard-eyebrow"><i /> PEOPLE OPERATIONS</span>
      <h1>{admin ? 'Payroll management' : 'My salary'}</h1><p>{admin ? 'Configure pay and review auditable monthly payroll.' : 'Your salary details and monthly payslips.'}</p></div></section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {admin ? <div className="payroll-admin-grid">
      <SalaryStructurePanel employees={employees} loading={loading} onSaved={() => setRefresh((value) => value + 1)} />
      <PayrollRunPanel runs={runs} month={month} onMonthChange={setMonth} loading={loading} onGenerated={() => setRefresh((value) => value + 1)} />
    </div> : myPayroll ? <PayrollEmployeeView payroll={myPayroll} /> : <div className="dashboard-loading" role="status">Loading salary details…</div>}
  </DashboardShell>;
}
