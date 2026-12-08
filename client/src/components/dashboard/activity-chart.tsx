type Point = { date: string; label: string; count: number };

export function ActivityChart({ points }: { points: Point[] }) {
  const max = Math.max(1, ...points.map((point) => point.count));
  return (
    <section className="dashboard-panel chart-panel" aria-labelledby="activity-chart-title">
      <div className="dashboard-panel-heading">
        <div><span className="panel-kicker">LAST 7 DAYS</span><h2 id="activity-chart-title">Workspace activity</h2></div>
        <span className="chart-legend"><i /> Activity</span>
      </div>
      {points.some((point) => point.count > 0) ? (
        <div className="activity-chart" role="img" aria-label={`Daily workspace activity: ${points.map((point) => `${point.label} ${point.count}`).join(', ')}`}>
          {points.map((point) => (
            <div className="activity-chart-column" key={point.date}>
              <span className="chart-count">{point.count || ''}</span>
              <div className="chart-track"><div className="chart-bar" style={{ height: `${Math.max(5, (point.count / max) * 100)}%` }} /></div>
              <span className="chart-day">{point.label}</span>
            </div>
          ))}
        </div>
      ) : <div className="chart-empty">Your recent activity will show here as your workspace gets moving.</div>}
    </section>
  );
}
