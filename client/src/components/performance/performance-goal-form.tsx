'use client';

import { useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { createGoal, type PerformanceEmployee } from '@/services/performance-api';

const categories = [
  ['delivery', 'Delivery'], ['quality', 'Quality'], ['growth', 'Growth'],
  ['collaboration', 'Collaboration'], ['leadership', 'Leadership'], ['other', 'Other'],
];
type KpiInput = { name: string; target: string; unit: string };

export function PerformanceGoalForm({ employees, selfEmployeeId, canAssign, onCreated }: {
  employees: PerformanceEmployee[]; selfEmployeeId: string; canAssign: boolean; onCreated: () => void;
}) {
  const [employeeId, setEmployeeId] = useState(selfEmployeeId);
  const [kpis, setKpis] = useState<KpiInput[]>([{ name: '', target: '', unit: '' }]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const targetEmployeeId = employeeId || selfEmployeeId || employees[0]?.id || '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true); setError('');
    try {
      await createGoal({
        employeeId: targetEmployeeId, title: form.get('title'), description: form.get('description'), category: form.get('category'),
        startDate: form.get('startDate'), targetDate: form.get('targetDate'),
        kpis: kpis.filter((item) => item.name.trim() && item.target !== '').map((item) => ({ ...item, target: Number(item.target), actual: 0 })),
      });
      formElement.reset(); setKpis([{ name: '', target: '', unit: '' }]); onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create this goal.'); }
    finally { setBusy(false); }
  }

  return <section className="performance-panel">
    <div className="performance-section-heading"><div><span className="panel-kicker">PLAN FORWARD</span><h2>Create a goal</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form className="performance-goal-form" onSubmit={(event) => void submit(event)}>
      {canAssign && <label className="performance-field performance-field-wide"><span>For employee</span><select value={targetEmployeeId} onChange={(event) => setEmployeeId(event.target.value)} required>
        {employees.map((person) => <option value={person.id} key={person.id}>{person.fullName} · {person.employeeId}</option>)}
      </select></label>}
      <label className="performance-field performance-field-wide"><span>Goal</span><input name="title" minLength={3} maxLength={120} placeholder="e.g. Improve onboarding completion" required /></label>
      <label className="performance-field performance-field-wide"><span>Description</span><textarea name="description" maxLength={800} placeholder="What outcome will this goal deliver?" /></label>
      <label className="performance-field"><span>Category</span><select name="category">{categories.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
      <label className="performance-field"><span>Start date</span><input name="startDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></label>
      <label className="performance-field"><span>Target date</span><input name="targetDate" type="date" required /></label>
      <div className="performance-kpi-builder performance-field-wide"><div className="performance-subheading"><strong>KPIs</strong><button type="button" onClick={() => setKpis((items) => items.length < 8 ? [...items, { name: '', target: '', unit: '' }] : items)}><Plus size={13} /> Add KPI</button></div>
        {kpis.map((item, index) => <div className="performance-kpi-input" key={index}>
          <input aria-label={`KPI ${index + 1} name`} placeholder="Measure" maxLength={80} value={item.name} onChange={(event) => setKpis((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, name: event.target.value } : row))} />
          <input aria-label={`KPI ${index + 1} target`} type="number" placeholder="Target" value={item.target} onChange={(event) => setKpis((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, target: event.target.value } : row))} />
          <input aria-label={`KPI ${index + 1} unit`} placeholder="Unit" maxLength={20} value={item.unit} onChange={(event) => setKpis((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, unit: event.target.value } : row))} />
          {kpis.length > 1 && <button type="button" aria-label="Remove KPI" onClick={() => setKpis((items) => items.filter((_, rowIndex) => rowIndex !== index))}><X size={14} /></button>}
        </div>)}
      </div>
      <div className="performance-form-actions performance-field-wide"><button className="dashboard-primary-link" type="submit" disabled={busy || !targetEmployeeId}>{busy ? 'Saving…' : 'Save goal'}</button></div>
    </form>
  </section>;
}
