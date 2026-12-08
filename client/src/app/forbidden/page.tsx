import Link from 'next/link';

export default function ForbiddenPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-eyebrow">ACCESS CONTROL</div>
        <h1>This area is restricted.</h1>
        <p className="auth-description">Your account does not have permission to open this page.</p>
        <Link className="auth-submit auth-link-button" href="/workspace">Return to your workspace</Link>
      </section>
    </main>
  );
}
