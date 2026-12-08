'use client';

import { useState, type FormEvent } from 'react';
import { PencilLine, Save, X } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { updateLeaveEntitlement, type LeaveBalance, type LeaveType, type PaidLeaveType } from '@/services/leave-api';
import { leaveTypeLabels } from './leave-labels';

const balanceTypes: LeaveType[] = ['casual', 'sick', 'earned', 'unpaid'];
const editableTypes: PaidLeaveType[] = ['casual', 'sick', 'earned'];

function BalanceRow({ balance, year, canManage, onSaved }: {
  balance: LeaveBalance; year: number; canManage: boolean; onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [type, setType] = useState<PaidLeaveType>('casual');
  const [days, setDays] = useState('0');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await updateLeaveEntitlement(balance.employeeId, year, type, Number(days));
      setEditing(false); onSaved();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update this allowance.'); }
    finally { setSaving(false); }
  }

  function beginEdit() { setType('casual'); setDays(String(balance.leaveTypes.casual.entitledDays)); setEditing(true); }

  return <article className={`leave-balance-row${balance.isOwn ? ' own' : ''}`}>
    <div className="leave-balance-person"><strong>{balance.employeeName}</strong><span>{balance.department || balance.employeeCode || (balance.isOwn ? 'Your balance' : 'Employee')}</span></div>
    <div className="leave-balance-types">{balanceTypes.map((leaveType) => {
      const item = balance.leaveTypes[leaveType];
      const remaining = Math.max(0, item.entitledDays - item.usedDays);
      return <div className="leave-balance-type" key={leaveType}><span>{leaveTypeLabels[leaveType]}</span>
        <strong>{leaveType === 'unpaid' ? `${item.usedDays} used` : `${remaining} days`}</strong>
        <small>{leaveType === 'unpaid' ? 'tracked' : `of ${item.entitledDays} · ${item.usedDays} used`}</small>
      </div>;
    })}</div>
    {canManage && <div className="leave-balance-actions">
      {!editing ? <button className="leave-quiet-button" type="button" onClick={beginEdit}><PencilLine size={14} /> Set allowance</button> : <form className="leave-balance-editor" onSubmit={(event) => void save(event)}>
        <label>Type<select value={type} onChange={(event) => { const next = event.target.value as PaidLeaveType; setType(next); setDays(String(balance.leaveTypes[next].entitledDays)); }}>
          {editableTypes.map((leaveType) => <option key={leaveType} value={leaveType}>{leaveTypeLabels[leaveType]}</option>)}
        </select></label>
        <label>Days<input type="number" min={balance.leaveTypes[type].usedDays} max="366" step="1" required value={days} onChange={(event) => setDays(event.target.value)} /></label>
        <button type="submit" disabled={saving}><Save size={14} /> {saving ? 'Saving' : 'Save'}</button>
        <button className="leave-icon-button" type="button" aria-label="Cancel allowance edit" onClick={() => setEditing(false)}><X size={15} /></button>
        {error && <AuthAlert kind="error">{error}</AuthAlert>}
      </form>}
    </div>}
  </article>;
}

export function LeaveBalancePanel({ balances, year, canManage, loading, onSaved }: {
  balances: LeaveBalance[]; year: number; canManage: boolean; loading: boolean; onSaved: () => void;
}) {
  return <section className="leave-panel">
    <header className="leave-panel-heading"><div><span className="leave-kicker">TIME OFF ALLOWANCE</span><h2>{canManage ? 'Team leave balances' : 'Your leave balance'}</h2></div>
      <span className="leave-year-chip">{year}</span></header>
    <p className="leave-panel-intro">Paid leave starts at zero until your organization sets an allowance. Unpaid days are tracked without a limit.</p>
    {loading ? <div className="dashboard-loading" role="status">Loading balances…</div> : balances.length ? <div className="leave-balance-list">
      {balances.map((balance) => <BalanceRow key={balance.employeeId} balance={balance} year={year} canManage={canManage} onSaved={onSaved} />)}
    </div> : <p className="leave-empty">No employee balance is linked to this account yet.</p>}
  </section>;
}
