'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { authRequest, type AuthRole } from '@/services/auth-api';
import type { DepartmentSummary } from '@/services/department-api';
import { AuthField } from './auth-field';
import type { InvitationInput } from './access-types';
import { roleLabels } from './access-types';

export function AccessInviteForm({ roles, busy, onGenerate }: {
  roles: AuthRole[]; busy: boolean; onGenerate: (input: InvitationInput) => Promise<boolean>;
}) {
  const [role, setRole] = useState<AuthRole>('employee');
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [departmentError, setDepartmentError] = useState('');

  useEffect(() => {
    let current = true;
    authRequest<{ departments: DepartmentSummary[] }>('/departments', { method: 'GET' })
      .then((result) => { if (current) setDepartments(result.departments.filter((item) => item.isActive)); })
      .catch((reason: unknown) => { if (current) setDepartmentError(reason instanceof Error ? reason.message : 'Could not load departments.'); });
    return () => { current = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const created = await onGenerate({
      fullName: String(values.get('fullName') ?? ''),
      email: String(values.get('email') ?? ''),
      role,
      departmentId: String(values.get('departmentId') ?? '') || undefined,
    });
    if (created) { form.reset(); setRole('employee'); }
  }

  return <form className="access-form" onSubmit={(event) => void submit(event)}>
    <AuthField label="Full name" name="fullName" minLength={2} maxLength={80} />
    <AuthField label="Work email" name="email" type="email" />
    <label className="auth-field" htmlFor="invite-role"><span>Workspace role</span>
      <select id="invite-role" name="role" value={role} onChange={(event) => setRole(event.target.value as AuthRole)}>
        {roles.map((item) => <option key={item} value={item}>{roleLabels[item]}</option>)}
      </select>
    </label>
    {['employee', 'team_manager'].includes(role) && <label className="auth-field" htmlFor="invite-department"><span>Department · optional</span>
      <select id="invite-department" name="departmentId" defaultValue="">
        <option value="">No department selected</option>
        {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      {departmentError && <small>{departmentError}</small>}
    </label>}
    <p className="access-form-note">Department selection applies to a matching unassigned employee profile, or when one is created during onboarding.</p>
    <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Generating link…' : 'Generate invitation link'}</button>
  </form>;
}
