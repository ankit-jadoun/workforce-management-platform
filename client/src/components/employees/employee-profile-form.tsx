'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';
import { AuthAlert } from '@/components/auth/auth-alert';
import { saveEmployee, type Employee, type ManagerOption } from '@/services/employee-api';
import { EmployeePersonalFields } from './employee-personal-fields';
import { EmployeeWorkFields } from './employee-work-fields';

type Props = { employee?: Employee; managers: ManagerOption[] };

export function EmployeeProfileForm({ employee, managers }: Props) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSaving(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await saveEmployee(employee?.id ?? null, values);
      router.replace(`/employees/${result.employee.id}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this employee.');
    } finally { setSaving(false); }
  }

  return (
    <form className="employee-profile-form" onSubmit={submit}>
      {error && <AuthAlert kind="error">{error}</AuthAlert>}
      <EmployeePersonalFields employee={employee} emailLocked={Boolean(employee && employee.accountStatus !== 'not_linked')} />
      <EmployeeWorkFields employee={employee} managers={managers} />
      <div className="employee-form-actions">
        <Link className="employee-secondary-button" href={employee ? `/employees/${employee.id}` : '/employees'}><ArrowLeft size={15} /> Cancel</Link>
        <button className="dashboard-primary-link" type="submit" disabled={saving}><Save size={15} />{saving ? 'Saving…' : employee ? 'Save changes' : 'Create employee'}</button>
      </div>
    </form>
  );
}
