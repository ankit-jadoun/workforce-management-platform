'use client';

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { LeaveRequest } from '@/services/leave-api';
import { leaveTypeLabels } from './leave-labels';

export function LeaveReviewPanel({ requests, canReview, onReview }: {
  requests: LeaveRequest[]; canReview: boolean; onReview: (request: LeaveRequest, decision: 'approved' | 'rejected', note: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const pending = requests.filter((request) => request.status === 'pending' && !request.isOwn);

  async function decide(request: LeaveRequest, decision: 'approved' | 'rejected') {
    const note = notes[request.id] ?? '';
    if (decision === 'rejected' && note.trim().length < 3) { setError('Add a short reason before declining a request.'); return; }
    setSaving(request.id); setError('');
    try { await onReview(request, decision, note); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not review this request.'); }
    finally { setSaving(''); }
  }

  return <section className="leave-panel leave-review-panel">
    <header className="leave-panel-heading"><div><span className="leave-kicker">NEEDS YOUR REVIEW</span><h2>Pending requests</h2></div>
      <span className="leave-count-chip">{pending.length} waiting</span></header>
    {!canReview ? <p className="leave-empty">Your manager or HR will review requests here.</p> : pending.length ? <div className="leave-review-list">
      {pending.map((request) => <article className="leave-review-card" key={request.id}>
        <div className="leave-review-person"><strong>{request.employeeName}</strong><span>{leaveTypeLabels[request.leaveType]} · {request.calendarDays} {request.calendarDays === 1 ? 'day' : 'days'}</span>
          <small>{request.startDate} – {request.endDate}</small></div>
        <p>{request.reason}</p>
        <textarea aria-label={`Review note for ${request.employeeName}`} rows={2} maxLength={400} placeholder="Optional approval note; required to decline" value={notes[request.id] ?? ''}
          onChange={(event) => setNotes((current) => ({ ...current, [request.id]: event.target.value }))} />
        <div className="leave-review-actions"><button type="button" disabled={saving === request.id} onClick={() => void decide(request, 'approved')}><Check size={14} /> Approve</button>
          <button className="decline" type="button" disabled={saving === request.id} onClick={() => void decide(request, 'rejected')}><X size={14} /> Decline</button></div>
      </article>)}
    </div> : <p className="leave-empty">No requests are waiting for review.</p>}
    {error && <p className="leave-inline-error" role="alert">{error}</p>}
  </section>;
}
