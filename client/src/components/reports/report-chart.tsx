'use client';

export type ChartRow = { label: string; value: number; detail?: string };

export function ReportChart({ title, rows, color = 'var(--primary)' }: { title: string; rows: ChartRow[]; color?: string }) {
  const maximum = Math.max(1, ...rows.map((row) => row.value));
  return <section className="report-chart-card">
    <h3>{title}</h3>
    {rows.length ? <div className="report-chart-list">{rows.map((row) => <div className="report-chart-row" key={row.label}>
      <div className="report-chart-label"><span>{row.label}</span><strong>{new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(row.value)}{row.detail ? ` · ${row.detail}` : ''}</strong></div>
      <div className="report-chart-track"><span style={{ width: `${row.value === 0 ? 0 : Math.max(3, (row.value / maximum) * 100)}%`, backgroundColor: color }} /></div>
    </div>)}</div> : <p className="report-chart-empty">No data in this period.</p>}
  </section>;
}
