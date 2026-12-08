import type { Employee, ManagerOption } from '@/services/employee-api';
import { EmployeeInput, EmployeeSelect } from './employee-field';

type Props = { employee?: Employee; managers: ManagerOption[] };

export function EmployeeWorkFields({ employee, managers }: Props) {
  return <fieldset className="employee-fieldset">
    <legend>Professional information</legend>
    {employee && <div className="employee-id-preview"><span>EMPLOYEE ID</span><strong>{employee.employeeId}</strong></div>}
    <div className="employee-form-grid">
      <EmployeeInput label="Department" name="department" defaultValue={employee?.department} readOnly={Boolean(employee?.departmentId)} />
      <EmployeeInput label="Designation" name="designation" defaultValue={employee?.designation} readOnly={Boolean(employee?.departmentId)} />
      <EmployeeSelect label="Reporting manager" name="reportingManagerId" defaultValue={employee?.reportingManagerId ?? ''} options={[
        ['', 'No manager assigned'], ...managers.map((manager) => [manager.id, `${manager.fullName} · ${manager.employeeId}`] as [string, string]),
      ]} />
      <EmployeeInput label="Joining date" name="joiningDate" type="date" defaultValue={employee?.joiningDate.slice(0, 10)} required />
      <EmployeeSelect label="Employment type" name="employmentType" defaultValue={employee?.employmentType ?? 'full_time'} options={[
        ['full_time', 'Full time'], ['part_time', 'Part time'], ['contract', 'Contract'], ['intern', 'Intern'],
      ]} required />
      <EmployeeInput label="Work location" name="workLocation" defaultValue={employee?.workLocation} />
      <EmployeeSelect label="Employment status" name="employmentStatus" defaultValue={employee?.employmentStatus ?? 'active'} options={[
        ['active', 'Active'], ['inactive', 'Inactive'], ['on_leave', 'On leave'], ['probation', 'Probation'], ['terminated', 'Terminated'],
      ]} required />
      <EmployeeInput label="Annual salary" name="salaryAmount" type="number" min={0} step="0.01" defaultValue={employee?.salaryAmount ?? ''} />
      <EmployeeSelect label="Currency" name="salaryCurrency" defaultValue={employee?.salaryCurrency ?? 'INR'} options={[
        ['INR', 'INR · Indian Rupee'], ['USD', 'USD · US Dollar'], ['EUR', 'EUR · Euro'], ['GBP', 'GBP · Pound Sterling'],
      ]} />
    </div>
    {employee?.departmentId && <p className="employee-field-note">This employee is assigned to a department. Update the team and designation from Departments.</p>}
  </fieldset>;
}
