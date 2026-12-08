import type { AuthRole } from '@/services/auth-api';

const roleLabels: Record<AuthRole, string> = {
  super_admin: 'Super Admin', hr_manager: 'HR Manager', team_manager: 'Team Manager', employee: 'Employee',
};

type RoleCount = { role: AuthRole; count: number };

export function RoleBreakdown({ roles }: { roles: RoleCount[] }) {
  const max = Math.max(1, ...roles.map((item) => item.count));
  const total = roles.reduce((sum, item) => sum + item.count, 0);
  return (
    <section className="dashboard-panel role-panel" aria-labelledby="role-breakdown-title">
      <div className="dashboard-panel-heading">
        <div><span className="panel-kicker">PEOPLE OVERVIEW</span><h2 id="role-breakdown-title">Workspace roles</h2></div>
        <span className="role-total">{total} total</span>
      </div>
      {roles.map((item, index) => (
        <div className="role-breakdown-row" key={item.role}>
          <div className="role-breakdown-label"><span>{roleLabels[item.role]}</span><strong>{item.count}</strong></div>
          <div className="role-breakdown-track" role="progressbar" aria-label={roleLabels[item.role]} aria-valuemin={0} aria-valuemax={max} aria-valuenow={item.count}>
            <span className={`role-breakdown-bar role-color-${index}`} style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </div>
      ))}
      {!total && <p className="chart-empty">Role totals will appear when people join your workspace.</p>}
    </section>
  );
}
