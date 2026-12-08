'use client';

import { MessageSquareText } from 'lucide-react';
import { ManagerFeedbackForm } from './performance-review-form';
import type { PerformanceReview } from '@/services/performance-api';

export function PerformanceReviewCard({ review, onChanged }: { review: PerformanceReview; onChanged: () => void }) {
  return <article className="performance-review-card">
    <div className="performance-review-heading"><span className="performance-icon"><MessageSquareText size={16} /></span><div><span className="panel-kicker">{review.employeeNumber}</span><h3>{review.period} review</h3></div>
      <span className={`performance-status status-${review.status}`}>{review.status === 'completed' ? 'Completed' : 'Awaiting manager'}</span>
    </div>
    <div className="performance-review-owner">{review.employeeName} <span>· Self rating {review.selfRating}/5</span></div>
    {review.selfSummary && <p>{review.selfSummary}</p>}
    <div className="performance-reflection-grid"><div><strong>Strengths</strong><p>{review.strengths || '—'}</p></div><div><strong>Growth areas</strong><p>{review.developmentAreas || '—'}</p></div></div>
    {review.status === 'completed' && <div className="performance-feedback-block"><strong>Manager feedback · {review.managerRating}/5</strong><p>{review.managerFeedback}</p>
      {review.developmentPlan && <><strong>Development plan</strong><p>{review.developmentPlan}</p></>}</div>}
    {review.canReview && review.status === 'self_submitted' && <ManagerFeedbackForm reviewId={review.id} onSubmitted={onChanged} />}
  </article>;
}
