'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { SalaryComponent } from '@/services/payroll-api';

const suggestions = ['HRA', 'Allowance', 'Bonus', 'PF', 'Professional Tax', 'Other deduction'];

export function SalaryComponentEditor({ components, onChange }: {
  components: SalaryComponent[]; onChange: (components: SalaryComponent[]) => void;
}) {
  function update(index: number, patch: Partial<SalaryComponent>) {
    onChange(components.map((component, itemIndex) => itemIndex === index ? { ...component, ...patch } : component));
  }

  return <section className="payroll-components">
    <header><div><span className="payroll-kicker">CONFIGURABLE COMPONENTS</span><p>Set each amount or percentage to match your organization policy.</p></div>
      <button className="payroll-quiet-button" type="button" disabled={components.length >= 20} onClick={() => onChange([...components, { name: '', kind: 'earning', method: 'fixed', amount: 0 }])}><Plus size={14} /> Add</button>
    </header>
    {components.map((component, index) => <div className="payroll-component-row" key={index}>
      <label>Name<input list="payroll-component-suggestions" required minLength={2} maxLength={60} value={component.name} onChange={(event) => update(index, { name: event.target.value })} placeholder="HRA, PF, bonus…" /></label>
      <label>Type<select value={component.kind} onChange={(event) => update(index, { kind: event.target.value as SalaryComponent['kind'] })}><option value="earning">Earning</option><option value="deduction">Deduction</option></select></label>
      <label>Calculation<select value={component.method} onChange={(event) => update(index, { method: event.target.value as SalaryComponent['method'] })}><option value="fixed">Fixed amount</option><option value="percent_basic">% of basic</option></select></label>
      <label>{component.method === 'fixed' ? 'Amount' : 'Percent'}<input type="number" min="0" step="0.01" max="1000000000" required value={component.amount} onChange={(event) => update(index, { amount: Number(event.target.value) })} /></label>
      <button className="payroll-icon-button" type="button" aria-label={`Remove ${component.name || 'component'}`} onClick={() => onChange(components.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14} /></button>
    </div>)}
    <datalist id="payroll-component-suggestions">{suggestions.map((label) => <option value={label} key={label} />)}</datalist>
    {!components.length && <p className="payroll-empty-small">Add allowances, bonuses, PF, professional tax, or other configured components.</p>}
  </section>;
}
