import Link from 'next/link';
import { Archive, Check, RotateCcw, UserRoundPen } from 'lucide-react';
import type { Employee } from '@/services/employee-api';

type Props = {
  employees: Employee[]; canManage: boolean; includeArchived: boolean;
  onStatus: (employee: Employee) => void; onArchive: (employee: Employee) => void; onRestore: (employee: Employee) => void;
};

const statusText: Record<string, string> = {
  active: 'Active', inactive: 'Inactive', on_leave: 'On leave', probation: 'Probation', terminated: 'Terminated',
};

export function EmployeeTable({ employees, canManage, includeArchived, onStatus, onArchive, onRestore }: Props) {
  return <div className="employee-table-wrap"><table className="employee-table">
    <thead><tr><th>Employee</th><th>Employee ID</th><th>Department</th><th>Status</th><th>Account</th><th aria-label="Actions" /></tr></thead>
    <tbody>{employees.map((employee) => <tr key={employee.id}>
      <td><Link className="employee-table-person" href={`/employees/${employee.id}`}>
        <span className="employee-table-avatar">{employee.fullName.charAt(0).toUpperCase()}</span>
        <span><strong>{employee.fullName}</strong><small>{employee.email}</small></span>
      </Link></td>
      <td><span className="employee-id-text">{employee.employeeId}</span></td>
      <td><span className="employee-table-job">{employee.designation || '—'}<small>{employee.department || 'No department'}</small></span></td>
      <td><span className={`employment-pill status-${employee.employmentStatus}`}>{statusText[employee.employmentStatus] ?? employee.employmentStatus}</span></td>
      <td><span className={`account-status status-${employee.accountStatus}`}>{employee.accountStatus.replace('_', ' ')}</span></td>
      <td><div className="employee-table-actions">
        {canManage && (includeArchived ? <button title="Restore profile" onClick={() => onRestore(employee)}><RotateCcw size={15} /></button> : <>
          <Link title="Edit employee" href={`/employees/${employee.id}/edit`}><UserRoundPen size={15} /></Link>
          <button title={employee.employmentStatus === 'active' ? 'Deactivate employee' : 'Activate employee'} onClick={() => onStatus(employee)}>
            {employee.employmentStatus === 'active' ? <Archive size={15} /> : <Check size={15} />}
          </button>
          <button title="Archive profile" onClick={() => onArchive(employee)}><Archive size={15} /></button>
        </>)}
      </div></td>
    </tr>)}</tbody>
  </table></div>;
}
