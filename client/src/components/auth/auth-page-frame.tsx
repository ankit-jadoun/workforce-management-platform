import type { ReactNode } from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/ui/brand-mark';

type Props = { eyebrow: string; title: string; description: string; children: ReactNode };

export function AuthPageFrame({ eyebrow, title, description, children }: Props) {
  return (
    <main className="auth-page">
      <header className="auth-nav"><BrandMark /><Link href="/">Back to home</Link></header>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-eyebrow">{eyebrow}</div>
        <h1 id="auth-title">{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </section>
      <footer className="auth-footnote">ONE WORKSPACE. EVERY TEAM. COMPLETE CONTROL.</footer>
    </main>
  );
}
