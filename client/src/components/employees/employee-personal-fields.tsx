import type { Employee } from '@/services/employee-api';
import { EmployeeInput, EmployeeSelect, EmployeeTextArea } from './employee-field';

export function EmployeePersonalFields({ employee, emailLocked }: { employee?: Employee; emailLocked: boolean }) {
  return <fieldset className="employee-fieldset">
    <legend>Personal information</legend>
    <div className="employee-form-grid">
      <EmployeeInput label="Full name" name="fullName" defaultValue={employee?.fullName} required />
      <EmployeeInput label="Work email" name="email" type="email" defaultValue={employee?.email} required readOnly={emailLocked} />
      <EmployeeInput label="Phone" name="phone" type="tel" defaultValue={employee?.phone} />
      <EmployeeInput label="Date of birth" name="dateOfBirth" type="date" defaultValue={employee?.dateOfBirth} />
      <EmployeeSelect label="Gender" name="gender" defaultValue={employee?.gender} options={[
        ['', 'Choose an option'], ['female', 'Female'], ['male', 'Male'], ['non_binary', 'Non-binary'], ['prefer_not_to_say', 'Prefer not to say'],
      ]} />
      <EmployeeInput label="Emergency contact" name="emergencyContactName" defaultValue={employee?.emergencyContactName} />
      <EmployeeInput label="Relationship" name="emergencyContactRelationship" defaultValue={employee?.emergencyContactRelationship} />
      <EmployeeInput label="Emergency phone" name="emergencyContactPhone" type="tel" defaultValue={employee?.emergencyContactPhone} />
      <EmployeeTextArea label="Address" name="address" defaultValue={employee?.address} />
    </div>
    {emailLocked && <p className="employee-field-note">This email is linked to a sign-in account. Change it through account access settings.</p>}
  </fieldset>;
}
