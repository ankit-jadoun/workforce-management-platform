'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRightLeft, UserMinus } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import {
  assignDepartmentEmployee, unassignDepartmentEmployee, type DepartmentDetails,
} from '@/services/department-api';

export function EmployeeAssignmentPanel({ details, onSaved }: { details: DepartmentDetails; onSaved: (value: DepartmentDetails) => void }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const result = await assignDepartmentEmployee(details.department.id, String(values.get('employeeId')), String(values.get('designationId') ?? ''));
      onSaved(result); form.reset();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not assign this employee.'); }
    finally { setSaving(false); }
  }

  async function unassign(employeeId: string) {
    if (!window.confirm('Remove this employee from the department?')) return;
    try { onSaved(await unassignDepartmentEmployee(details.department.id, employeeId)); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this assignment.'); }
  }

  async function changeDesignation(employeeId: string, designationId: string) {
    try { onSaved(await assignDepartmentEmployee(details.department.id, employeeId, designationId)); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this designation.'); }
  }

  return <section className="department-panel department-assignment-panel">
    <div className="department-panel-heading"><div><span className="department-panel-kicker">TEAM ROSTER</span><h2>Employee assignments <small>{details.stats.employeeCount}</small></h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form className="department-assignment-form" onSubmit={assign}>
      <label>Employee<select name="employeeId" required defaultValue="" disabled={!details.unassignedEmployees.length}>
        <option value="" disabled>Choose an unassigned employee</option>
        {details.unassignedEmployees.map((item) => <option key={item.id} value={item.id}>{item.fullName} · {item.employeeId}</option>)}
      </select></label>
      <label>Designation<select name="designationId" defaultValue="">
        <option value="">No designation yet</option>
        {details.designations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <button className="dashboard-primary-link" disabled={saving || !details.unassignedEmployees.length}><ArrowRightLeft size={14} /> Assign</button>
    </form>
    {!details.unassignedEmployees.length && <p className="department-muted">All active employee profiles are assigned to a department.</p>}
    {details.employees.length ? <div className="department-roster-wrap"><table className="department-roster"><thead><tr><th>Employee</th><th>Designation</th><th>Status</th><th>Joined</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
      <tbody>{details.employees.map((item) => <tr key={item.id}><td><strong>{item.fullName}</strong><small>{item.employeeId} · {item.email}</small></td>
        <td><select aria-label={`Designation for ${item.fullName}`} value={item.designationId ?? ''} onChange={(event) => void changeDesignation(item.id, event.target.value)}>
          <option value="">Unassigned</option>{details.designations.map((title) => <option key={title.id} value={title.id}>{title.name}</option>)}
        </select></td><td><span className={`department-status status-${item.employmentStatus}`}>{item.employmentStatus.replace('_', ' ')}</span></td>
        <td>{new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date(item.joiningDate))}</td>
        <td><button type="button" aria-label={`Remove ${item.fullName}`} title="Remove from department" onClick={() => void unassign(item.id)}><UserMinus size={15} /></button></td></tr>)}</tbody>
    </table></div> : <div className="department-empty-compact">Assign employees to see the department roster.</div>}
  </section>;
}
