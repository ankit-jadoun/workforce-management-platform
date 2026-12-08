import { RequireAuth } from '@/components/auth/require-auth';
import { PerformanceScreen } from '@/components/performance/performance-screen';

export default function PerformancePage() {
  return <RequireAuth><PerformanceScreen /></RequireAuth>;
}
