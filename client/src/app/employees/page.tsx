import { RequireAuth } from '@/components/auth/require-auth';
import { EmployeeDirectoryScreen } from '@/components/employees/employee-directory-screen';

export default function EmployeesPage() {
  return <RequireAuth><EmployeeDirectoryScreen /></RequireAuth>;
}
