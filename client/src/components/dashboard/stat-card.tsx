import type { LucideIcon } from 'lucide-react';

type Props = { label: string; value: string | number; note: string; icon: LucideIcon; tone: string };

export function StatCard({ label, value, note, icon: Icon, tone }: Props) {
  return (
    <article className="dashboard-stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={18} strokeWidth={1.8} /></div>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <span className="stat-note">{note}</span>
    </article>
  );
}
