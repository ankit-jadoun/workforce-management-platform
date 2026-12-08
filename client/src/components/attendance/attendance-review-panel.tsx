'use client';

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { reviewAttendanceCorrection, type CorrectionRequest } from '@/services/attendance-api';

export function AttendanceReviewPanel({ requests, canReview, onReviewed, timeZone }: {
  requests: CorrectionRequest[]; canReview: boolean; onReviewed: () => void; timeZone: string;
}) {
  const [error, setError] = useState('');
  const pending = requests.filter((request) => request.status === 'pending');

  async function review(id: string, decision: 'approved' | 'rejected') {
    try { await reviewAttendanceCorrection(id, decision); setError(''); onReviewed(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not review this request.'); }
  }

  return <section className="attendance-panel">
    <div className="attendance-panel-heading"><div><span className="attendance-kicker">CORRECTION QUEUE</span><h2>{canReview ? 'Requests for review' : 'Your requests'} <small>{pending.length} pending</small></h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {requests.length ? <div className="attendance-request-list">{requests.slice(0, 30).map((request) => <article className="attendance-request" key={request.id}>
      <div><strong>{request.employeeName}</strong><span>{request.date} · {request.status}</span><p>{request.reason}</p>
        {(request.checkInAt || request.checkOutAt) && <small>{request.checkInAt ? `In ${new Date(request.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone })}` : 'Check-in unchanged'} · {request.checkOutAt ? `Out ${new Date(request.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone })}` : 'Check-out unchanged'}</small>}
      </div>
      {canReview && request.status === 'pending' && <div className="attendance-review-actions">
        <button type="button" aria-label="Approve correction" onClick={() => void review(request.id, 'approved')}><Check size={15} /></button>
        <button type="button" aria-label="Reject correction" onClick={() => void review(request.id, 'rejected')}><X size={15} /></button>
      </div>}
    </article>)}</div> : <p className="attendance-empty-note">No attendance correction requests yet.</p>}
  </section>;
}
