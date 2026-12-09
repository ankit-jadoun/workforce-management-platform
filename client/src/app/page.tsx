import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  DollarSign,
  Sparkles,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { AnimatedCard } from "@/components/motion/animated-card";
import { AnimatedSection } from "@/components/motion/animated-section";
import { BackendStatus } from "@/components/shared/backend-status";
import { SmoothButton } from "@/components/ui/smooth-button";
import { DemoAccessSection } from "@/components/landing/demo-access-section";
import { DemoReviews } from "@/components/landing/demo-reviews";
import { WorkflowSection } from "@/components/landing/workflow-section";

const metrics = [
  { icon: UsersRound, label: "PEOPLE", value: "128", detail: "Across 8 teams" },
  { icon: Clock3, label: "ATTENDANCE", value: "94%", detail: "Present today" },
  {
    icon: CalendarDays,
    label: "LEAVE TO REVIEW",
    value: "08",
    detail: "Requests waiting",
  },
];

const teams = [
  {
    initials: "PD",
    name: "Product & Design",
    detail: "12 people · 3 goals",
    status: "On track",
  },
  {
    initials: "EN",
    name: "Engineering",
    detail: "32 people · 2 updates",
    status: "On track",
  },
  {
    initials: "OP",
    name: "Operations",
    detail: "18 people · 1 request",
    status: "Review",
  },
];

const features = [
  {
    icon: UsersRound,
    title: "People & access",
    detail:
      "Employee profiles, teams, roles, and reporting lines in one place.",
  },
  {
    icon: CalendarDays,
    title: "Attendance & leave",
    detail: "Daily attendance, leave requests, balances, and approvals.",
  },
  {
    icon: DollarSign,
    title: "Payroll & records",
    detail: "Salary history, payroll runs, payslips, and private documents.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Hiring & growth",
    detail: "Track candidates, interviews, goals, and performance reviews.",
  },
];

export default function Home() {
  return (
    <main className="showcase-page workforce-landing">
      <header className="showcase-nav workforce-nav">
        <Link
          className="workforce-wordmark"
          href="/"
          aria-label="Workforce home"
        >
          <span className="workforce-brand-icon">
            <UsersRound size={18} />
          </span>
          <span>Workforce</span>
        </Link>
        <nav className="workforce-nav-links" aria-label="Main navigation">
          <Link href="#platform">Platform</Link>
          <Link href="#demo-access">Demo access</Link>
          <Link href="#stories">Stories</Link>
        </nav>
        <BackendStatus />
        <Link className="sign-in-link" href="/login">
          Sign in <ArrowUpRight size={14} />
        </Link>
      </header>

      <section className="workforce-hero">
        <AnimatedSection className="workforce-copy">
          <span className="workforce-eyebrow">
            <Sparkles size={14} /> WORKFORCE MANAGEMENT, CONNECTED
          </span>
          <h1>
            Your people.
            <br />
            <span>All in sync.</span>
          </h1>
          <p>
            Bring employee records, attendance, leave, payroll, hiring, and
            performance into one clear workspace.
          </p>
          <div className="workforce-actions">
            <SmoothButton href="/login">
              Sign in to your workspace <ArrowUpRight size={16} />
            </SmoothButton>
            <Link className="workforce-secondary-link" href="#demo-access">
              Explore demo roles
            </Link>
          </div>
          <div className="workforce-trust-line">
            <span /> One workspace for every team
          </div>
        </AnimatedSection>

        <AnimatedCard className="workforce-preview" delay={0.12}>
          <div className="preview-heading">
            <div>
              <span className="preview-kicker">SAMPLE WORKSPACE</span>
              <h2>People overview</h2>
            </div>
            <span className="preview-date">TODAY</span>
          </div>

          <div className="preview-metrics">
            {metrics.map(({ icon: Icon, label, value, detail }) => (
              <article className="preview-metric" key={label}>
                <span className="preview-icon">
                  <Icon size={16} />
                </span>
                <small>{label}</small>
                <strong>{value}</strong>
                <span className="preview-detail">{detail}</span>
              </article>
            ))}
          </div>

          <div className="preview-activity">
            <div className="preview-activity-heading">
              <div>
                <span className="preview-kicker">TEAM PULSE</span>
                <h3>Across your teams</h3>
              </div>
              <span className="preview-sample-label">Illustrative data</span>
            </div>
            {teams.map((team) => (
              <div className="preview-team" key={team.name}>
                <span className="preview-team-icon">{team.initials}</span>
                <span className="preview-team-copy">
                  <strong>{team.name}</strong>
                  <small>{team.detail}</small>
                </span>
                <span
                  className={`preview-team-status ${team.status === "Review" ? "needs-review" : ""}`}
                >
                  {team.status}
                </span>
              </div>
            ))}
          </div>
        </AnimatedCard>
      </section>

      <section className="workforce-platform" id="platform">
        <div className="platform-heading">
          <span className="workforce-eyebrow">THE WORK BEHIND GREAT TEAMS</span>
          <h2>People operations, without the scattered tools.</h2>
          <p>Everyday workforce tasks belong in one dependable place.</p>
        </div>

        <div className="workforce-feature-grid">
          {features.map(({ icon: Icon, title, detail }) => (
            <article className="workforce-feature" key={title}>
              <span className="feature-icon">
                <Icon size={19} />
              </span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <WorkflowSection />
      <DemoAccessSection />
      <DemoReviews />

      <section className="workforce-final-cta" aria-labelledby="final-cta-title">
        <span className="workforce-eyebrow">A CLEARER WAY TO WORK</span>
        <h2 id="final-cta-title">Bring your people and daily work into sync.</h2>
        <p>Choose a role, explore the real workflows, and see how Workforce fits together.</p>
        <div className="workforce-final-actions">
          <Link className="demo-primary-cta" href="#demo-access">
            Choose a demo role <ArrowUpRight size={15} />
          </Link>
          <Link className="demo-secondary-cta" href="/login">
            Sign in to a workspace
          </Link>
        </div>
      </section>

      <footer className="workforce-footer">
        <span>WORKFORCE MANAGEMENT FOR THE WHOLE TEAM</span>
        <Link href="/login">
          Open your workspace <ArrowUpRight size={13} />
        </Link>
      </footer>
    </main>
  );
}
