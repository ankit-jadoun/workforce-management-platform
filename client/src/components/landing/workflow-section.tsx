import { ArrowDownRight, ArrowRight, CircleCheck, UserRoundPlus } from 'lucide-react';

const steps = [
  { number: '01', icon: UserRoundPlus, title: 'Bring people in', detail: 'Create employee records, set team roles, and connect reporting lines.' },
  { number: '02', icon: CircleCheck, title: 'Keep the day moving', detail: 'Coordinate attendance, leave requests, documents, and team updates.' },
  { number: '03', icon: ArrowRight, title: 'Make better decisions', detail: 'Review people trends, payroll history, hiring, and performance in context.' },
];

export function WorkflowSection() {
  return (
    <section className="landing-workflow" aria-labelledby="workflow-title">
      <div className="demo-section-heading">
        <span className="workforce-eyebrow">A SIMPLE DAILY RHYTHM</span>
        <h2 id="workflow-title">From first day to everyday growth.</h2>
        <p>Follow the connected path through a modern employee lifecycle.</p>
      </div>
      <div className="workflow-grid">
        {steps.map(({ number, icon: Icon, title, detail }, index) => (
          <article className="workflow-step" key={number}>
            <div className="workflow-step-top"><span>STEP {number}</span><Icon size={17} /></div>
            <h3>{title}</h3>
            <p>{detail}</p>
            {index < steps.length - 1 && <ArrowDownRight className="workflow-connector" size={18} aria-hidden="true" />}
          </article>
        ))}
      </div>
    </section>
  );
}
