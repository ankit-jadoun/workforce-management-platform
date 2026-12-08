import { authRequest, type AuthRole } from './auth-api';

export type DashboardData = {
  user: { fullName: string; role: AuthRole; email: string; createdAt: string };
  stats: { total: number; active: number; verified: number; invited: number };
  teamAssigned: number | null;
  roles: Array<{ role: AuthRole; count: number }>;
  sessions: number;
  globalView: boolean;
  trend: Array<{ date: string; label: string; count: number }>;
  activities: Array<{
    id: string;
    type: string;
    actorName: string;
    subjectName: string | null;
    createdAt: string;
  }>;
};

export function loadDashboard(): Promise<DashboardData> {
  return authRequest<DashboardData>('/dashboard', { method: 'GET' });
}
