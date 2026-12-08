'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Building2, Plus, UsersRound } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { archiveDepartment, createDepartment, listDepartments, type DepartmentSummary } from '@/services/department-api';

export function DepartmentDirectoryScreen() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let current = true;
    listDepartments().then((result) => { if (current) setDepartments(result.departments); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load departments.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    const form = event.currentTarget;
    try { await createDepartment(Object.fromEntries(new FormData(form))); form.reset(); setError(''); setRefresh((value) => value + 1); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create this department.'); }
    finally { setSaving(false); }
  }

  async function archive(id: string) {
    if (!window.confirm('Archive this department? It must have no assigned employees.')) return;
    try { await archiveDepartment(id); setRefresh((value) => value + 1); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not archive this department.'); }
  }

  if (!user) return null;
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Departments">
    <header className="department-page-heading"><div><span className="dashboard-eyebrow"><i /> ORGANIZATION</span><h1>Departments</h1><p>Shape the teams and roles across your workspace.</p></div></header>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form className="department-create-form" onSubmit={submit}>
      <div><span className="department-panel-kicker">NEW DEPARTMENT</span><h2>Build a team space</h2></div>
      <label>Department name<input name="name" minLength={2} maxLength={80} placeholder="e.g. People Operations" required /></label>
      <label>Description<input name="description" maxLength={300} placeholder="What this department owns" /></label>
      <button className="dashboard-primary-link" disabled={saving}><Plus size={15} />{saving ? 'Adding…' : 'Add department'}</button>
    </form>
    {loading ? <div className="dashboard-loading" role="status">Loading departments…</div> : departments.length ?
      <section className="department-grid" aria-label="Departments">
        {departments.map((item) => <article className="department-card" key={item.id}>
          <div className="department-card-top"><span className="department-icon"><Building2 size={17} /></span><button type="button" className="department-text-action" onClick={() => void archive(item.id)}>Archive</button></div>
          <Link className="department-card-title" href={`/departments/${item.id}`}>{item.name}</Link>
          <p>{item.description || 'No department description yet.'}</p>
          <div className="department-card-stats"><span><UsersRound size={14} /> {item.employeeCount} people</span><span>{item.designationCount} designations</span></div>
          <div className="department-card-foot"><span>{item.activeCount} active · {item.onLeaveCount} on leave</span><span>{item.headEmployeeId ? 'Head assigned' : 'No head set'}</span></div>
        </article>)}
      </section> : <div className="department-empty"><Building2 size={22} /><h2>Your teams start here</h2><p>Create a department, then add designations and assign employees.</p></div>}
  </DashboardShell>;
}
