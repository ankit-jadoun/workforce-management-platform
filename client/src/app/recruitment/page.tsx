import { RequireAuth } from '@/components/auth/require-auth';
import { RecruitmentScreen } from '@/components/recruitment/recruitment-screen';

export default function RecruitmentPage() {
  return <RequireAuth><RecruitmentScreen /></RequireAuth>;
}
