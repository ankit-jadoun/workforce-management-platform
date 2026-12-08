'use client';

import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { requestAttendanceCorrection } from '@/services/attendance-api';

export function AttendanceCorrectionForm({ date, timeZone, onSubmitted }: { date: string; timeZone: string; onSubmitted: () => void }) {
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSaved(false); setSaving(true);
    const form = event.currentTarget;
    const values = new FormData(form);
    const input: Record<string, string> = { date: String(values.get('date')), reason: String(values.get('reason')) };
    if (values.get('checkInAt')) input.checkInAt = String(values.get('checkInAt'));
    if (values.get('checkOutAt')) input.checkOutAt = String(values.get('checkOutAt'));
    try { await requestAttendanceCorrection(input); form.reset(); setSaved(true); onSubmitted(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not submit this correction.'); }
    finally { setSaving(false); }
  }

  return <section className="attendance-panel">
    <div className="attendance-panel-heading"><div><span className="attendance-kicker">NEED A CHANGE?</span><h2>Request a correction</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}{saved && <p className="attendance-success" role="status">Your request is with HR for review.</p>}
    <form className="attendance-correction-form" onSubmit={submit}>
      <label>Date<input type="date" name="date" defaultValue={date} max={date} required /></label>
      <p className="attendance-timezone-note">Times below use {timeZone}.</p>
      <label>Correct check-in<input type="datetime-local" name="checkInAt" /></label>
      <label>Correct check-out<input type="datetime-local" name="checkOutAt" /></label>
      <label className="attendance-field-wide">Reason<textarea name="reason" minLength={10} maxLength={500} placeholder="Tell HR what needs to be corrected" required /></label>
      <button className="dashboard-primary-link" disabled={saving}><Send size={14} />{saving ? 'Sending…' : 'Send request'}</button>
    </form>
  </section>;
}
