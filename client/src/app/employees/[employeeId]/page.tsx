import { RequireAuth } from '@/components/auth/require-auth';
import { EmployeeProfileScreen } from '@/components/employees/employee-profile-screen';

export default async function EmployeeProfilePage({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  return <RequireAuth><EmployeeProfileScreen employeeId={employeeId} /></RequireAuth>;
}
