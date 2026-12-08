'use client';

import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import {
  cancelLeaveRequest, getLeaveBalances, getLeaveCalendar, getLeaveRequests, reviewLeaveRequest,
  type LeaveBalance, type LeaveCalendarEvent, type LeaveRequest,
} from '@/services/leave-api';
import { LeaveApplicationForm } from './leave-application-form';
import { LeaveBalancePanel } from './leave-balance-panel';
import { LeaveCalendar } from './leave-calendar';
import { LeaveRequestList } from './leave-request-list';
import { LeaveReviewPanel } from './leave-review-panel';

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function LeaveScreen() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [today, setToday] = useState('');
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [events, setEvents] = useState<LeaveCalendarEvent[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loadedKey, setLoadedKey] = useState('');
  const [refresh, setRefresh] = useState(0);
  const year = Number(month.slice(0, 4));
  const loadKey = `${user?.id ?? 'guest'}:${month}:${refresh}`;
  const loading = loadedKey !== loadKey;
  const canManage = user?.role === 'super_admin' || user?.role === 'hr_manager' || user?.role === 'team_manager';
  const canReview = canManage;

  useEffect(() => {
    if (!user) return;
    let current = true;
    Promise.allSettled([getLeaveRequests(), getLeaveBalances(year), getLeaveCalendar(month)]).then(([requestResult, balanceResult, calendarResult]) => {
      if (!current) return;
      const failures: string[] = [];
      if (requestResult.status === 'fulfilled') { setRequests(requestResult.value.requests); setToday(requestResult.value.today); }
      else failures.push(requestResult.reason instanceof Error ? requestResult.reason.message : 'Could not load leave requests.');
      if (balanceResult.status === 'fulfilled') setBalances(balanceResult.value.balances);
      else failures.push(balanceResult.reason instanceof Error ? balanceResult.reason.message : 'Could not load leave balances.');
      if (calendarResult.status === 'fulfilled') setEvents(calendarResult.value.events);
      else failures.push(calendarResult.reason instanceof Error ? calendarResult.reason.message : 'Could not load the leave calendar.');
      setError(failures[0] ?? '');
    }).finally(() => { if (current) setLoadedKey(loadKey); });
    return () => { current = false; };
  }, [user, month, year, refresh, loadKey]);

  function changed(message: string) { setError(''); setSuccess(message); setRefresh((value) => value + 1); }

  async function cancel(request: LeaveRequest) {
    await cancelLeaveRequest(request.id); changed('Your pending leave request was cancelled.');
  }

  async function review(request: LeaveRequest, decision: 'approved' | 'rejected', note: string) {
    await reviewLeaveRequest(request.id, decision, note);
    changed(decision === 'approved' ? 'Leave request approved.' : 'Leave request declined.');
  }

  if (!user) return null;
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Leaves">
    <section className="leave-page-heading"><div><span className="dashboard-eyebrow"><i /> PEOPLE OPERATIONS</span>
      <h1>Leave management</h1><p>Plan time away with clear balances and a thoughtful approval flow.</p></div>
      <label className="leave-month-picker"><CalendarDays size={16} /><span>Planner month</span><input type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label>
    </section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {success && <p className="leave-success" role="status">{success}</p>}
    <section className="leave-main-grid">
      <LeaveApplicationForm minDate={today || new Date().toISOString().slice(0, 10)} onSubmitted={() => changed('Your leave request was sent for review.')} />
      <LeaveBalancePanel balances={balances} year={year} canManage={canManage} loading={loading} onSaved={() => changed('Leave allowance updated.')} />
    </section>
    {canReview && <LeaveReviewPanel requests={requests} canReview={canReview} onReview={review} />}
    <LeaveCalendar month={month} events={events} />
    <LeaveRequestList requests={requests} loading={loading} onCancel={cancel} />
  </DashboardShell>;
}
