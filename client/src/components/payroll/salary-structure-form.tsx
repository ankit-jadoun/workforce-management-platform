'use client';

import { useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { savePayrollStructure, type PayrollEmployee, type SalaryComponent } from '@/services/payroll-api';
import { formatMoney } from './payroll-format';
import { SalaryComponentEditor } from './salary-component-editor';

function effectiveDefault(employee: PayrollEmployee) {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const startDate = employee.joiningDate > localToday ? employee.joiningDate : localToday;
  if (!employee.structure || localToday > employee.structure.effectiveFrom) return startDate;
  const next = new Date(`${employee.structure.effectiveFrom}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const nextDate = next.toISOString().slice(0, 10);
  return nextDate > employee.joiningDate ? nextDate : employee.joiningDate;
}

export function SalaryStructureForm({ employee, onSaved }: { employee: PayrollEmployee; onSaved: () => void }) {
  const [effectiveFrom, setEffectiveFrom] = useState(effectiveDefault(employee));
  const [basicSalary, setBasicSalary] = useState(String(employee.structure?.basicSalary ?? ''));
  const [currency, setCurrency] = useState(employee.structure?.currency ?? employee.legacyCurrency ?? 'INR');
  const [components, setComponents] = useState<SalaryComponent[]>(employee.structure?.components ?? []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSaving(true);
    try {
      await savePayrollStructure(employee.employeeId, { effectiveFrom, basicSalary: Number(basicSalary), currency, components });
      onSaved();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save this salary structure.'); }
    finally { setSaving(false); }
  }

  return <form className="payroll-structure-form" onSubmit={(event) => void submit(event)}>
    <div className="payroll-form-employee"><span className="payroll-kicker">SALARY STRUCTURE</span><h3>{employee.employeeName}</h3><p>{employee.employeeCode} · {employee.department || 'No department'}</p></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <div className="payroll-structure-fields">
      <label>Basic salary<input type="number" min="0" step="0.01" max="1000000000000" required value={basicSalary} onChange={(event) => setBasicSalary(event.target.value)} /></label>
      <label>Currency<input type="text" minLength={3} maxLength={3} required value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} /></label>
      <label>Effective from<input type="date" min={employee.structure?.effectiveFrom ? undefined : employee.joiningDate} required value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /></label>
    </div>
    {employee.legacySalary !== null && !employee.structure && <p className="payroll-legacy-note">Annual profile salary: {formatMoney(employee.legacySalary, employee.legacyCurrency)} per year. Enter the monthly basic salary and components here before generating payroll.</p>}
    {employee.structure?.history.length ? <div className="payroll-revision-history"><span className="payroll-kicker">RECENT SALARY REVISIONS</span>
      {[...employee.structure.history].reverse().slice(0, 3).map((revision) => <p key={`${revision.effectiveFrom}-${revision.changedAt}`}>
        <strong>{revision.effectiveFrom}</strong><span>{formatMoney(revision.basicSalary, revision.currency)}</span>
        <small>{revision.changedByName ? `${revision.changedByName} · ` : ''}{new Date(revision.changedAt).toLocaleDateString()}</small>
      </p>)}</div> : null}
    <SalaryComponentEditor components={components} onChange={setComponents} />
    <button className="payroll-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save salary structure'} <Save size={14} /></button>
  </form>;
}
