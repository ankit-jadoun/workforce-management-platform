'use client';

import { useState } from 'react';
import { Download, WalletCards } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { downloadPayslip, type MyPayroll, type PayrollItem } from '@/services/payroll-api';
import { formatMoney, formatPayrollMonth } from './payroll-format';

export function PayrollEmployeeView({ payroll }: { payroll: MyPayroll }) {
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');
  const salary = payroll.currentSalary;

  async function download(item: PayrollItem & { runId: string; month: string }) {
    setError(''); setDownloading(item.runId);
    try { await downloadPayslip(item.runId, payroll.employeeId, `payslip-${item.month}-${payroll.employeeCode}.pdf`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not download this payslip.'); }
    finally { setDownloading(''); }
  }

  return <>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <section className="payroll-panel payroll-personal-summary">
      <header className="payroll-panel-heading"><div><span className="payroll-kicker">MY COMPENSATION</span><h2>{payroll.employeeName}</h2><p>{payroll.employeeCode}</p></div><span className="payroll-summary-icon"><WalletCards size={19} /></span></header>
      {salary ? <>
        <p className="payroll-effective-note">Current structure effective {salary.effectiveFrom} · {salary.currency}</p>
        <div className="payroll-total-cards"><article><span>Basic salary</span><strong>{formatMoney(salary.basicSalary, salary.currency)}</strong></article>
          <article><span>Gross salary</span><strong>{formatMoney(salary.grossSalary, salary.currency)}</strong></article>
          <article><span>Deductions</span><strong>{formatMoney(salary.deductions, salary.currency)}</strong></article>
          <article className="net"><span>Estimated net pay</span><strong>{formatMoney(salary.netSalary, salary.currency)}</strong></article></div>
        <div className="payroll-personal-components">{salary.components.map((component) => <div key={`${component.kind}-${component.name}`}><span>{component.name}<small>{component.kind === 'earning' ? 'Earning' : 'Deduction'}</small></span>
          <strong>{formatMoney(component.amount, salary.currency)}</strong></div>)}</div>
      </> : <p className="payroll-empty-small">Your salary structure has not been configured by HR yet.</p>}
    </section>
    <section className="payroll-panel"><header className="payroll-panel-heading"><div><span className="payroll-kicker">PAYSLIPS</span><h2>Salary history</h2></div><span className="payroll-count-chip">{payroll.history.length} months</span></header>
      {payroll.history.length ? <div className="payroll-personal-history">{payroll.history.map((item) => <article key={item.runId}>
        <div><strong>{formatPayrollMonth(item.month)}</strong><span>Net pay · {formatMoney(item.netSalary, item.currency)}</span></div>
        <button className="payroll-quiet-button" type="button" disabled={downloading === item.runId} onClick={() => void download(item)}><Download size={14} />{downloading === item.runId ? 'Preparing…' : 'Payslip PDF'}</button>
      </article>)}</div> : <p className="payroll-empty-small">Payslips appear after HR generates a monthly payroll run.</p>}
    </section>
    {salary?.history.length ? <section className="payroll-panel"><header className="payroll-panel-heading"><div><span className="payroll-kicker">STRUCTURE CHANGES</span><h2>Salary revisions</h2></div></header>
      <div className="payroll-personal-history">{[...salary.history].reverse().map((revision) => <article key={`${revision.effectiveFrom}-${revision.changedAt}`}>
        <div><strong>{revision.effectiveFrom}</strong><span>Basic salary · {formatMoney(revision.basicSalary, revision.currency)}</span></div>
        <small>{revision.changedByName ? `${revision.changedByName} · ` : ''}${new Date(revision.changedAt).toLocaleDateString()}</small>
      </article>)}</div>
    </section> : null}
  </>;
}
