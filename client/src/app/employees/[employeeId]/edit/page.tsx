import { RequireAuth } from '@/components/auth/require-auth';
import { EmployeeEditorScreen } from '@/components/employees/employee-editor-screen';

export default async function EditEmployeePage({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  return <RequireAuth roles={['super_admin', 'hr_manager']}><EmployeeEditorScreen employeeId={employeeId} /></RequireAuth>;
}
