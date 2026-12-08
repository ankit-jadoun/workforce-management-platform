'use client';

import { useState, type FormEvent } from 'react';
import { CalendarClock } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { updateInterview, type RecruitmentInterview } from '@/services/recruitment-api';

export function InterviewCard({ interview, onChanged }: { interview: RecruitmentInterview; onChanged: () => void }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const values = new FormData(event.currentTarget); setBusy(true); setError('');
    try { await updateInterview(interview.id, { status: 'completed', rating: Number(values.get('rating')), feedback: values.get('feedback') }); onChanged(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save interview feedback.'); }
    finally { setBusy(false); }
  }
  async function cancel() {
    setBusy(true); setError('');
    try { await updateInterview(interview.id, { status: 'cancelled' }); onChanged(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not cancel this interview.'); }
    finally { setBusy(false); }
  }
  return <article className="recruitment-interview-card">
    <div className="recruitment-interview-summary"><CalendarClock size={14} /><span>{new Date(interview.scheduledAt).toLocaleString()}</span><small>{interview.type.replace('_', ' ')} · {interview.interviewerName}</small><strong>{interview.status}</strong></div>
    {interview.status === 'scheduled' && <form className="recruitment-feedback-form" onSubmit={(event) => void finish(event)}>
      <label><span>Rating</span><select name="rating" defaultValue="3">{[1, 2, 3, 4, 5].map((rating) => <option value={rating} key={rating}>{rating}/5</option>)}</select></label>
      <label className="recruitment-feedback-wide"><span>Feedback</span><textarea name="feedback" minLength={10} maxLength={1500} placeholder="Interview notes and recommendation" required /></label>
      <div className="recruitment-feedback-wide recruitment-form-actions"><button className="employee-secondary-button" disabled={busy}>{busy ? 'Saving…' : 'Complete interview'}</button><button type="button" className="recruitment-text-button" onClick={() => void cancel()} disabled={busy}>Cancel</button></div>
    </form>}
    {interview.status === 'completed' && <p className="recruitment-interview-feedback">{interview.rating}/5 · {interview.feedback}</p>}
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
  </article>;
}
