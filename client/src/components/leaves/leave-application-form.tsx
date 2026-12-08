'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { submitLeaveRequest, type LeaveType } from '@/services/leave-api';

const options: { value: LeaveType; label: string }[] = [
  { value: 'casual', label: 'Casual leave' }, { value: 'sick', label: 'Sick leave' },
  { value: 'earned', label: 'Earned leave' }, { value: 'unpaid', label: 'Unpaid leave' },
];

export function LeaveApplicationForm({ minDate, onSubmitted }: { minDate: string; onSubmitted: () => void }) {
  const [leaveType, setLeaveType] = useState<LeaveType>('casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await submitLeaveRequest({ leaveType, startDate, endDate, reason });
      setStartDate(''); setEndDate(''); setReason(''); onSubmitted();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not submit this request.'); }
    finally { setSaving(false); }
  }

  return <form className="leave-form" onSubmit={(event) => void submit(event)}>
    <header><span className="leave-kicker">NEW REQUEST</span><h2>Plan time away</h2><p>Requests are reviewed by your manager or HR.</p></header>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <label>Leave type<select value={leaveType} onChange={(event) => setLeaveType(event.target.value as LeaveType)}>
      {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
    </select></label>
    <div className="leave-date-fields">
      <label>From<input type="date" min={minDate} required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
      <label>Through<input type="date" min={startDate || minDate} required value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
    </div>
    <label>Reason<textarea required minLength={4} maxLength={600} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Share a short note for your reviewer" /></label>
    <p className="leave-form-note">Days include weekends. Requests cannot cross calendar years.</p>
    <button className="leave-primary-button" type="submit" disabled={saving || !startDate || !endDate}>
      {saving ? 'Submitting…' : 'Submit request'} <ArrowUpRight size={15} />
    </button>
  </form>;
}
