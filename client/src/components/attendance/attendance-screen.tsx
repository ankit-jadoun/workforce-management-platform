'use client';

import { useEffect, useState } from 'react';
import { CalendarCheck2, Clock3, LogIn, LogOut } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import {
  checkIn, checkOut, getAttendance, getCorrectionRequests, getMonthlyAttendance, getMyAttendance,
  markAbsences, type AttendanceData, type CorrectionRequest, type MonthlyAttendance,
} from '@/services/attendance-api';
import { AttendanceCorrectionForm } from './attendance-correction-form';
import { AttendanceReviewPanel } from './attendance-review-panel';
import { AttendanceTable, MonthlyAttendanceTable } from './attendance-table';

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return <article className={`attendance-stat tone-${tone}`}><span>{label}</span><strong>{value}</strong></article>;
}

export function AttendanceScreen() {
  const { user } = useAuth();
  const [date, setDate] = useState('');
  const [today, setToday] = useState('');
  const [daily, setDaily] = useState<AttendanceData | null>(null);
  const [mine, setMine] = useState<AttendanceData | null>(null);
  const [monthly, setMonthly] = useState<MonthlyAttendance[]>([]);
  const [requests, setRequests] = useState<CorrectionRequest[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [punchError, setPunchError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const canManage = user?.role === 'super_admin' || user?.role === 'hr_manager';

  useEffect(() => {
    if (!user) return;
    let current = true;
    const monthlyTask = date ? getMonthlyAttendance(date.slice(0, 7)) : Promise.resolve({ month: '', rows: [] });
    const mineTask = canManage ? Promise.resolve(null) : getMyAttendance();
    Promise.allSettled([getAttendance(date || undefined), mineTask, monthlyTask, getCorrectionRequests()])
      .then(([dayResult, mineResult, monthResult, correctionResult]) => {
        if (!current) return;
        if (dayResult.status === 'fulfilled') { setDaily(dayResult.value); setToday(dayResult.value.today); if (!date) setDate(dayResult.value.today); }
        else setError(dayResult.reason instanceof Error ? dayResult.reason.message : 'Could not load attendance.');
        if (mineResult.status === 'fulfilled') setMine(mineResult.value);
        else setPunchError(mineResult.reason instanceof Error ? mineResult.reason.message : 'No employee profile is linked for check-in.');
        if (monthResult.status === 'fulfilled') setMonthly(monthResult.value.rows);
        if (correctionResult.status === 'fulfilled') setRequests(correctionResult.value.requests);
      }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [date, refresh, user, canManage]);

  async function punch(action: 'in' | 'out') {
    setSaving(true); setPunchError(''); setSuccess('');
    try { if (action === 'in') await checkIn(); else await checkOut(); setRefresh((value) => value + 1); }
    catch (reason) { setPunchError(reason instanceof Error ? reason.message : 'Could not record your attendance.'); }
    finally { setSaving(false); }
  }

  async function markTodayAbsent() {
    if (!window.confirm(`Mark unrecorded employees absent for ${date}?`)) return;
    try { const result = await markAbsences(date); setError(''); setSuccess(`${result.created} absent records added.`); setRefresh((value) => value + 1); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not mark absences.'); }
  }

  if (!user) return null;
  const self = mine?.attendance[0];
  const openShift = Boolean(self?.checkInAt && !self.checkOutAt);
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Attendance">
    <section className="attendance-page-heading"><div><span className="dashboard-eyebrow"><i /> PEOPLE OPERATIONS</span><h1>Attendance</h1><p>Keep track of workdays, hours, and corrections.</p></div>
      <label className="attendance-date-filter">Attendance date<input type="date" value={date} max={today || date} onChange={(event) => setDate(event.target.value)} /></label>
    </section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {success && <p className="attendance-success" role="status">{success}</p>}
    {!canManage && <section className="attendance-overview">
      <article className="attendance-clock-card"><div className="attendance-clock-copy"><span className="attendance-kicker">YOUR TIME CLOCK</span><h2>{openShift ? 'You are checked in' : 'Ready when you are'}</h2>
        <p>{self?.checkInAt ? `Checked in at ${new Date(self.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: daily?.settings.timeZone ?? 'UTC' })}` : `Your configured shift is ${daily?.settings.shiftStart ?? '09:00'}–${daily?.settings.shiftEnd ?? '17:00'} (${daily?.settings.timeZone ?? 'UTC'}).`}</p>
        {punchError && <p className="attendance-clock-message" role="status">{punchError}</p>}</div>
        <div className="attendance-clock-actions"><button type="button" disabled={saving || !mine || openShift} onClick={() => void punch('in')}><LogIn size={15} />{saving ? 'Saving…' : 'Check in'}</button>
          <button type="button" disabled={saving || !openShift} onClick={() => void punch('out')}><LogOut size={15} />Check out</button></div>
      </article>
      <article className="attendance-shift-note"><span className="attendance-clock-icon"><Clock3 size={17} /></span><strong>Hours are calculated automatically</strong><p>Late arrival, early departure, and half-day status follow the shift settings configured by your API administrator.</p></article>
    </section>}
    <section className="attendance-stats" aria-label="Selected date summary">
      <Stat label="Present" value={daily?.summary.present ?? 0} tone="mint" /><Stat label="Late" value={daily?.summary.late ?? 0} tone="amber" />
      <Stat label="Half day" value={daily?.summary.half_day ?? 0} tone="violet" /><Stat label="Absent" value={daily?.summary.absent ?? 0} tone="coral" />
    </section>
    <section className="attendance-panel"><div className="attendance-panel-heading"><div><span className="attendance-kicker">DAILY REGISTER</span><h2>Attendance records</h2></div>
      {canManage && <button className="employee-secondary-button" type="button" onClick={() => void markTodayAbsent()}><CalendarCheck2 size={14} /> Mark absences</button>}</div>
      {loading ? <div className="dashboard-loading" role="status">Loading attendance…</div> : <AttendanceTable rows={daily?.attendance ?? []} timeZone={daily?.settings.timeZone} />}
    </section>
    <section className="attendance-panel"><div className="attendance-panel-heading"><div><span className="attendance-kicker">MONTHLY REPORT</span><h2>{date ? new Date(`${date}-01T00:00:00`).toLocaleDateString('en', { month: 'long', year: 'numeric' }) : 'Loading month…'}</h2></div></div><MonthlyAttendanceTable rows={monthly} /></section>
    <div className={`attendance-lower-grid${canManage ? ' single-panel' : ''}`}>{!canManage && date && <AttendanceCorrectionForm date={date} timeZone={daily?.settings.timeZone ?? 'UTC'} onSubmitted={() => setRefresh((value) => value + 1)} />}
      <AttendanceReviewPanel requests={requests} canReview={Boolean(canManage)} timeZone={daily?.settings.timeZone ?? 'UTC'} onReviewed={() => setRefresh((value) => value + 1)} /></div>
  </DashboardShell>;
}
