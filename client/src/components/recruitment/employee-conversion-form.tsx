'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { getDepartment, listDepartments, type DepartmentSummary, type Designation } from '@/services/department-api';
import { getEmployees, getManagerOptions, type ManagerOption } from '@/services/employee-api';
import { createHiredEmployeeProfile, type RecruitmentApplication } from '@/services/recruitment-api';

const otherLocation = '__other__';
const employmentTypes = [
  ['full_time', 'Full-time'], ['part_time', 'Part-time'], ['contract', 'Contract'],
];

export function EmployeeConversionForm({ application, onCancel, onCreated }: {
  application: RecruitmentApplication; onCancel: () => void; onCreated: () => void;
}) {
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [locations, setLocations] = useState<string[]>(['Remote']);
  const [departmentId, setDepartmentId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [loadedDesignationDepartment, setLoadedDesignationDepartment] = useState('');
  const [locationChoice, setLocationChoice] = useState(application.job?.location ?? '');
  const [loadingOptions, setLoadingOptions] = useState(true);
  const loadingDesignations = Boolean(departmentId && loadedDesignationDepartment !== departmentId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const candidate = application.candidate;
  const jobType = application.job?.employmentType ?? 'full_time';
  const defaultType = employmentTypes.some(([value]) => value === jobType) ? jobType : 'full_time';

  useEffect(() => {
    let current = true;
    Promise.all([listDepartments(), getManagerOptions()]).then(([departmentResult, managerResult]) => {
      if (!current) return;
      const active = departmentResult.departments.filter((item) => item.isActive);
      setDepartments(active);
      setManagers(managerResult.managers);
      const match = active.find((item) => item.name.toLowerCase() === application.job?.department?.toLowerCase());
      if (match) setDepartmentId(match.id);
    }).catch((reason: unknown) => {
      if (current) setError(reason instanceof Error ? reason.message : 'Could not load onboarding options.');
    }).finally(() => { if (current) setLoadingOptions(false); });
    getEmployees({ page: 1, pageSize: 100 }).then((result) => {
      if (!current) return;
      const known = result.employees.map((item) => item.workLocation).filter(Boolean);
      const jobLocation = application.job?.location ?? '';
      setLocations([...new Set([...known, jobLocation, 'Remote'].filter(Boolean))].sort());
    }).catch(() => undefined);
    return () => { current = false; };
  }, [application.job?.department, application.job?.location]);

  useEffect(() => {
    if (!departmentId) return;
    let current = true;
    getDepartment(departmentId).then((result) => { if (current) setDesignations(result.designations); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load designations.'); })
      .finally(() => { if (current) setLoadedDesignationDepartment(departmentId); });
    return () => { current = false; };
  }, [departmentId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    const values: Record<string, unknown> = Object.fromEntries(new FormData(event.currentTarget));
    values.departmentId = departmentId;
    values.designationId = designationId;
    values.workLocation = locationChoice === otherLocation ? values.customLocation : locationChoice;
    delete values.locationChoice; delete values.customLocation;
    try { await createHiredEmployeeProfile(application.id, values); onCreated(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create the employee profile.'); }
    finally { setSaving(false); }
  }

  return <div className="recruitment-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
    <section className="recruitment-conversion-modal" role="dialog" aria-modal="true" aria-labelledby="conversion-title">
      <header className="recruitment-conversion-heading"><div><span className="panel-kicker">ONBOARDING</span><h2 id="conversion-title">Create Employee Profile</h2>
        <p>Candidate details are prefilled. Complete the employment information below.</p></div>
        <button type="button" className="recruitment-modal-close" onClick={onCancel} aria-label="Close onboarding form"><X size={17} /></button>
      </header>
      {error && <AuthAlert kind="error">{error}</AuthAlert>}
      {loadingOptions ? <div className="dashboard-loading" role="status">Loading departments and managers…</div> : !departments.length ?
        <p className="recruitment-empty-inline">Add an active department before converting this candidate.</p> : <form className="recruitment-conversion-form" onSubmit={(event) => void submit(event)}>
        <label><span>Full name</span><input name="fullName" defaultValue={candidate?.fullName ?? ''} maxLength={80} required /></label>
        <label><span>Email</span><input name="email" type="email" defaultValue={candidate?.email ?? ''} maxLength={254} required /></label>
        <label><span>Phone</span><input name="phone" type="tel" defaultValue={candidate?.phone ?? ''} maxLength={30} /></label>
        <label><span>Department</span><select value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); setDesignationId(''); setDesignations([]); setLoadedDesignationDepartment(''); setError(''); }} required>
          <option value="">Select department</option>{departments.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        <label><span>Designation</span><select value={designationId} onChange={(event) => setDesignationId(event.target.value)} required disabled={!departmentId || loadingDesignations}>
          <option value="">{loadingDesignations ? 'Loading…' : 'Select designation'}</option>{designations.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        <label><span>Employment type</span><select name="employmentType" defaultValue={defaultType}>{employmentTypes.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label><span>Joining date</span><input name="joiningDate" type="date" required /></label>
        <label><span>Annual salary</span><input name="salaryAmount" type="number" min="0.01" step="0.01" placeholder="Enter annual salary" required /></label>
        <label><span>Currency</span><select name="salaryCurrency" defaultValue="INR"><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option></select></label>
        <label><span>Reporting manager</span><select name="reportingManagerId" defaultValue=""><option value="">No manager assigned</option>
          {managers.map((item) => <option value={item.id} key={item.id}>{item.fullName} · {item.employeeId}</option>)}
        </select></label>
        <label><span>Work location</span><select name="locationChoice" value={locationChoice} onChange={(event) => setLocationChoice(event.target.value)} required>
          <option value="">Select location</option>{locations.map((item) => <option value={item} key={item}>{item}</option>)}<option value={otherLocation}>Other location…</option>
        </select></label>
        {locationChoice === otherLocation && <label><span>Enter location</span><input name="customLocation" maxLength={100} required /></label>}
        <div className="recruitment-employee-id"><span>Employee ID</span><strong>Generated automatically when saved</strong></div>
        {departmentId && !loadingDesignations && !designations.length && <p className="recruitment-designation-hint">Add a designation to this department before continuing.</p>}
        <div className="recruitment-conversion-actions"><button type="button" className="employee-secondary-button" onClick={onCancel}>Cancel</button>
          <button className="dashboard-primary-link" type="submit" disabled={saving || loadingDesignations || !designationId}>{saving ? 'Creating profile…' : 'Create employee profile'}</button></div>
      </form>}
    </section>
  </div>;
}
