'use client';

import { useState, type FormEvent } from 'react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { submitManagerReview, submitSelfReview } from '@/services/performance-api';

function currentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-Q${Math.ceil((now.getMonth() + 1) / 3)}`;
}

export function PerformanceReviewForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true); setError('');
    try {
      await submitSelfReview({ period: values.get('period'), selfRating: Number(values.get('selfRating')), selfSummary: values.get('selfSummary'), strengths: values.get('strengths'), developmentAreas: values.get('developmentAreas') });
      onSubmitted();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not submit your self-review.'); }
    finally { setBusy(false); }
  }

  return <section className="performance-panel">
    <div className="performance-section-heading"><div><span className="panel-kicker">REFLECT</span><h2>Self-review</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form className="performance-review-form" onSubmit={(event) => void submit(event)}>
      <label className="performance-field"><span>Review period</span><input name="period" defaultValue={currentPeriod()} pattern="\d{4}-Q[1-4]" title="Use format YYYY-Q1" required /></label>
      <label className="performance-field"><span>Self rating</span><select name="selfRating" defaultValue="3">{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}</select></label>
      <label className="performance-field performance-field-wide"><span>How did the period go?</span><textarea name="selfSummary" maxLength={1200} placeholder="Summarize your impact and progress." /></label>
      <label className="performance-field"><span>Strengths</span><textarea name="strengths" maxLength={1000} placeholder="What worked well?" /></label>
      <label className="performance-field"><span>Growth areas</span><textarea name="developmentAreas" maxLength={1000} placeholder="What would you like to improve?" /></label>
      <div className="performance-form-actions performance-field-wide"><button className="dashboard-primary-link" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit self-review'}</button></div>
    </form>
  </section>;
}

export function ManagerFeedbackForm({ reviewId, onSubmitted }: { reviewId: string; onSubmitted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      await submitManagerReview(reviewId, {
        managerRating: Number(values.get('managerRating')), managerFeedback: values.get('managerFeedback'), developmentPlan: values.get('developmentPlan'),
      });
      onSubmitted();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save manager feedback.'); }
    finally { setBusy(false); }
  }
  return <form className="performance-manager-form" onSubmit={(event) => void submit(event)}>
    <h4>Manager feedback</h4>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <label className="performance-field"><span>Rating</span><select name="managerRating" defaultValue="3">{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}</select></label>
    <label className="performance-field"><span>Feedback</span><textarea name="managerFeedback" minLength={10} maxLength={1500} placeholder="Share specific feedback" required /></label>
    <label className="performance-field"><span>Development plan</span><textarea name="developmentPlan" maxLength={1200} placeholder="Agree on next steps" /></label>
    <button className="employee-secondary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Finalize review'}</button>
  </form>;
}
