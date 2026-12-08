'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { archiveEmployee, changeEmployeeStatus, exportEmployees, getEmployees, restoreEmployee, roleAllowsEmployeeManagement, type Employee, type EmployeeFilters, type EmployeeList } from '@/services/employee-api';
import { EmployeeFiltersBar } from './employee-filters';
import { EmployeeTable } from './employee-table';

export function EmployeeDirectoryScreen() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EmployeeFilters>({ page: 1, pageSize: 10, sortBy: 'fullName', sortOrder: 'asc', includeArchived: false });
  const [data, setData] = useState<EmployeeList | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const isAdmin = user ? roleAllowsEmployeeManagement(user.role) : false;

  useEffect(() => {
    if (!user) return;
    let current = true;
    getEmployees(filters).then((result) => { if (current) setData(result); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load employees.'); });
    return () => { current = false; };
  }, [filters, reload, user]);

  if (!user) return null;

  async function runAction(action: () => Promise<unknown>) {
    setError(''); setBusy(true);
    try { await action(); setReload((value) => value + 1); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'The employee record could not be updated.'); }
    finally { setBusy(false); }
  }

  function archive(employee: Employee) {
    if (window.confirm(`Archive ${employee.fullName}'s profile? It can be restored later.`)) {
      void runAction(() => archiveEmployee(employee.id));
    }
  }

  async function downloadExport() {
    setError('');
    try {
      const blob = await exportEmployees(filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'employees.csv'; link.click(); URL.revokeObjectURL(url);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not export employee records.'); }
  }

  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Employees">
    <section className="employee-page-heading">
      <div><span className="dashboard-eyebrow"><i /> PEOPLE DIRECTORY</span><h1>Employees</h1><p>Know the people behind the work.</p></div>
      {isAdmin && <div className="employee-heading-actions"><button className="employee-secondary-button" onClick={() => void downloadExport()}>Export CSV</button>
        <Link className="dashboard-primary-link" href="/employees/new">Add employee</Link></div>}
    </section>
    {isAdmin && <div className="employee-archive-toggle"><label><input type="checkbox" checked={Boolean(filters.includeArchived)} onChange={(event) => setFilters({ ...filters, includeArchived: event.target.checked, page: 1 })} /> Include archived profiles</label></div>}
    {isAdmin && <EmployeeFiltersBar filters={filters} includeArchived={Boolean(filters.includeArchived)} onApply={setFilters} />}
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {busy && <p className="employee-action-status" role="status">Updating employee record…</p>}
    {!data ? <div className="dashboard-loading" role="status">Loading employee records…</div> : <>
      <div className="employee-results-heading"><strong>{data.pagination.total} {data.pagination.total === 1 ? 'person' : 'people'}</strong><span>Showing page {data.pagination.page} of {Math.max(1, data.pagination.totalPages)}</span></div>
      {data.employees.length ? <EmployeeTable employees={data.employees} canManage={isAdmin} includeArchived={Boolean(filters.includeArchived)}
        onStatus={(employee) => void runAction(() => changeEmployeeStatus(employee.id, employee.employmentStatus === 'active' ? 'inactive' : 'active'))}
        onArchive={archive} onRestore={(employee) => void runAction(() => restoreEmployee(employee.id))} />
        : <div className="employee-empty"><h2>No employee records found</h2><p>{isAdmin ? 'Add a profile or adjust your filters.' : 'There are no employee profiles in your view yet.'}</p></div>}
      <div className="employee-pagination"><button disabled={data.pagination.page <= 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Previous</button>
        <span>Page {data.pagination.page}</span><button disabled={data.pagination.page >= data.pagination.totalPages} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button></div>
    </>}
  </DashboardShell>;
}
