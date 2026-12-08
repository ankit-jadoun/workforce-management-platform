import { RequireAuth } from '@/components/auth/require-auth';
import { DashboardScreen } from '@/components/dashboard/dashboard-screen';

export default function DashboardPage() {
  return <RequireAuth><DashboardScreen /></RequireAuth>;
}
