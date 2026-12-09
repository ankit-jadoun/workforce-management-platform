import { Quote } from 'lucide-react';

const sampleReviews = [
  {
    quote: 'I can move from today’s attendance to leave approvals without stitching together spreadsheets.',
    name: 'Maya R.',
    role: 'People Operations',
  },
  {
    quote: 'The team view makes it easier to understand who is available before planning the week.',
    name: 'Arjun K.',
    role: 'Team Lead',
  },
  {
    quote: 'My profile, attendance, and leave information are easy to find in one place.',
    name: 'Nisha S.',
    role: 'Employee',
  },
];

export function DemoReviews() {
  return (
    <section className="demo-reviews" id="stories" aria-labelledby="demo-reviews-title">
      <div className="demo-section-heading">
        <span className="workforce-eyebrow">A FEEL FOR THE EXPERIENCE</span>
        <h2 id="demo-reviews-title">Made for the people behind the process.</h2>
        <p>Illustrative sample feedback—not reviews from real customers.</p>
      </div>
      <div className="demo-review-grid">
        {sampleReviews.map((review) => (
          <figure className="demo-review-card" key={review.name}>
            <Quote size={19} aria-hidden="true" />
            <blockquote>{review.quote}</blockquote>
            <figcaption><strong>{review.name}</strong><span>{review.role} · Sample profile</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
