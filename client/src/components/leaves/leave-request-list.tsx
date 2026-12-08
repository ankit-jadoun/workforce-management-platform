'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import type { LeaveRequest } from '@/services/leave-api';
import { leaveStatusLabels, leaveTypeLabels } from './leave-labels';

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function LeaveRequestList({ requests, loading, onCancel }: {
  requests: LeaveRequest[]; loading: boolean; onCancel: (request: LeaveRequest) => Promise<void>;
}) {
  const [cancelling, setCancelling] = useState('');
  async function cancel(request: LeaveRequest) {
    setCancelling(request.id);
    try { await onCancel(request); } finally { setCancelling(''); }
  }

  return <section className="leave-panel">
    <header className="leave-panel-heading"><div><span className="leave-kicker">REQUEST HISTORY</span><h2>Recent leave</h2></div>
      <span className="leave-count-chip">{requests.length} requests</span></header>
    {loading ? <div className="dashboard-loading" role="status">Loading requests…</div> : requests.length ? <div className="leave-request-list">
      {requests.map((request) => <article className="leave-request-card" key={request.id}>
        <div className="leave-request-main"><div className="leave-request-title"><strong>{leaveTypeLabels[request.leaveType]} leave</strong>
          <span className={`leave-status status-${request.status}`}>{leaveStatusLabels[request.status]}</span></div>
          <p>{formatDate(request.startDate)}{request.endDate !== request.startDate ? ` – ${formatDate(request.endDate)}` : ''} · {request.calendarDays} {request.calendarDays === 1 ? 'day' : 'days'}</p>
          <span className="leave-request-reason">{request.reason}</span>
          {request.reviewNote && <span className="leave-review-note">Reviewer note: {request.reviewNote}</span>}
        </div>
        {!request.isOwn && <span className="leave-request-employee">{request.employeeName}</span>}
        {request.isOwn && request.status === 'pending' && <button className="leave-quiet-button" type="button" disabled={cancelling === request.id} onClick={() => void cancel(request)}>
          <X size={14} /> {cancelling === request.id ? 'Cancelling' : 'Cancel'}
        </button>}
      </article>)}
    </div> : <p className="leave-empty">Your leave history will appear here.</p>}
  </section>;
}
