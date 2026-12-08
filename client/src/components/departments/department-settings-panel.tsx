'use client';

import { useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { updateDepartment, type DepartmentDetails } from '@/services/department-api';

export function DepartmentSettingsPanel({ details, onSaved }: { details: DepartmentDetails; onSaved: (value: DepartmentDetails) => void }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await updateDepartment(details.department.id, {
        name: values.name, description: values.description, headEmployeeId: values.headEmployeeId || null,
      });
      onSaved(result);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save department details.'); }
    finally { setSaving(false); }
  }

  return <form key={`${details.department.name}-${details.department.headEmployeeId ?? ''}`} className="department-panel" onSubmit={submit}>
    <div className="department-panel-heading"><div><span className="department-panel-kicker">DEPARTMENT PROFILE</span><h2>Team details</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <label>Department name<input name="name" defaultValue={details.department.name} minLength={2} maxLength={80} required /></label>
    <label>Description<input name="description" defaultValue={details.department.description} maxLength={300} /></label>
    <label>Department head<select name="headEmployeeId" defaultValue={details.department.headEmployeeId ?? ''}>
      <option value="">No department head</option>
      {details.employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName} · {employee.employeeId}</option>)}
    </select></label>
    <button className="employee-secondary-button" type="submit" disabled={saving}><Save size={14} />{saving ? 'Saving…' : 'Save details'}</button>
  </form>;
}
