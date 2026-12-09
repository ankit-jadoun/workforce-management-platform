'use client';

import { useState } from 'react';
import { BadgeDollarSign, ChevronRight } from 'lucide-react';
import type { PayrollEmployee } from '@/services/payroll-api';
import { formatMoney } from './payroll-format';
import { SalaryStructureForm } from './salary-structure-form';

export function SalaryStructurePanel({ employees, loading, onSaved }: {
  employees: PayrollEmployee[]; loading: boolean; onSaved: () => void;
}) {
  const [selectedId, setSelectedId] = useState('');
  const selected = employees.find((employee) => employee.employeeId === selectedId) ?? null;
  return <section className="payroll-panel">
    <header className="payroll-panel-heading"><div><span className="payroll-kicker">COMPENSATION</span><h2>Salary structures</h2></div>
      <span className="payroll-count-chip">{employees.length} employees</span></header>
    {loading ? <div className="dashboard-loading" role="status">Loading salary structures…</div> : <div className="payroll-structure-layout">
      <div className="payroll-employee-list">{employees.map((employee) => <button className={`payroll-employee-option${selectedId === employee.employeeId ? ' active' : ''}`} type="button" key={employee.employeeId} onClick={() => setSelectedId(employee.employeeId)}>
        <span className="payroll-avatar"><BadgeDollarSign size={15} /></span><span><strong>{employee.employeeName}</strong><small>{employee.employeeCode} · {employee.department || 'No department'}</small></span>
        <span className={`payroll-structure-state${employee.structure ? ' configured' : ''}`}>{employee.structure ? formatMoney(employee.structure.basicSalary, employee.structure.currency) : employee.legacySalary !== null ? `${formatMoney(employee.legacySalary, employee.legacyCurrency)} / year` : 'Not set'}</span><ChevronRight size={14} />
      </button>)}
        {!employees.length && <p className="payroll-empty-small">No active employee profiles are available.</p>}
      </div>
      {selected ? <SalaryStructureForm key={`${selected.employeeId}-${selected.structure?.effectiveFrom ?? 'new'}`} employee={selected} onSaved={onSaved} /> : <div className="payroll-structure-placeholder">
        <BadgeDollarSign size={22} /><strong>Choose an employee</strong><p>Set basic pay and configurable earning or deduction components.</p>
      </div>}
    </div>}
  </section>;
}
