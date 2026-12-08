import { RequireAuth } from '@/components/auth/require-auth';
import { EmployeeEditorScreen } from '@/components/employees/employee-editor-screen';

export default function NewEmployeePage() {
  return <RequireAuth roles={['super_admin', 'hr_manager']}><EmployeeEditorScreen /></RequireAuth>;
}
