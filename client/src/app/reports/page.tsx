import { RequireAuth } from '@/components/auth/require-auth';
import { ReportsScreen } from '@/components/reports/reports-screen';

export default function ReportsPage() {
  return <RequireAuth><ReportsScreen /></RequireAuth>;
}
