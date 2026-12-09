'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, MapPin, Pencil, UsersRound } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { apiBaseUrl } from '@/services/auth-api';
import { getEmployee, roleAllowsEmployeeManagement, type Employee } from '@/services/employee-api';
import { EmployeeDocumentsPanel } from './employee-documents-panel';
import { EmployeeInviteAction } from './employee-invite-action';
import { EmployeePhotoControl } from './employee-photo-control';

function label(value?: string) {
  return value ? value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : '—';
}

function Info({ label: title, value }: { label: string; value?: string | number | null }) {
  return <div className="employee-info-item"><span>{title}</span><strong>{value || '—'}</strong></div>;
}

export function EmployeeProfileScreen({ employeeId }: { employeeId: string }) {
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isSelf, setIsSelf] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let current = true;
    getEmployee(employeeId).then((result) => {
      if (current) { setEmployee(result.employee); setIsSelf(result.isSelf); }
    }).catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load this profile.'); });
    return () => { current = false; };
  }, [employeeId, refresh]);

  if (!user) return null;
  const canManage = roleAllowsEmployeeManagement(user.role);
  const profileUrl = employee?.profilePhotoUrl ? `${apiBaseUrl}${employee.profilePhotoUrl}` : undefined;
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Employee profile">
    <section className="employee-page-heading"><div><Link href="/employees"><ArrowLeft size={14} /> Employees</Link>
      <h1>Employee profile</h1><p>People details in one calm, easy-to-find place.</p></div>
      {employee && canManage && <Link className="employee-secondary-button" href={`/employees/${employee.id}/edit`}><Pencil size={14} /> Edit profile</Link>}
    </section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {!employee && !error ? <div className="dashboard-loading" role="status">Loading employee profile…</div> : employee && <>
      <section className="employee-profile-hero">
        <div className="employee-profile-avatar" role={profileUrl ? 'img' : undefined} aria-label={profileUrl ? `${employee.fullName} profile photo` : undefined}
          style={profileUrl ? { backgroundImage: `url("${profileUrl}")` } : undefined}>{!profileUrl && employee.fullName.charAt(0).toUpperCase()}</div>
        <div className="employee-profile-name"><span className="panel-kicker">{employee.employeeId}</span><h2>{employee.fullName}</h2>
          <p>{employee.designation || 'Team member'}{employee.department ? ` · ${employee.department}` : ''}</p>
          <div className="employee-profile-tags"><span className={`employment-pill status-${employee.employmentStatus}`}>{label(employee.employmentStatus)}</span>
            <span className="role-pill">{label(employee.employmentType)}</span></div>
        </div>
        <div className="employee-profile-quick"><span><CalendarDays size={14} /> Joined {new Date(employee.joiningDate).toLocaleDateString()}</span>
          <span><MapPin size={14} /> {employee.workLocation || 'Location not set'}</span><span><UsersRound size={14} /> {employee.accountStatus.replace('_', ' ')}</span></div>
        {canManage && <EmployeePhotoControl employeeId={employee.id} onSaved={() => setRefresh((value) => value + 1)} />}
      </section>
      {canManage && employee.accountStatus === 'not_linked' && <EmployeeInviteAction fullName={employee.fullName} email={employee.email} departmentId={employee.departmentId}
        onSent={() => setRefresh((value) => value + 1)} />}
      <div className="employee-detail-grid">
        <section className="employee-detail-panel"><div className="employee-detail-heading"><div><span className="panel-kicker">PERSONAL</span><h2>Personal information</h2></div></div>
          <div className="employee-info-grid"><Info label="Work email" value={employee.email} /><Info label="Phone" value={employee.phone} />
            <Info label="Date of birth" value={employee.dateOfBirth ? new Date(`${employee.dateOfBirth}T00:00:00`).toLocaleDateString() : ''} />
            <Info label="Gender" value={label(employee.gender)} /><Info label="Address" value={employee.address} />
            <Info label="Emergency contact" value={employee.emergencyContactName} /><Info label="Relationship" value={employee.emergencyContactRelationship} />
            <Info label="Emergency phone" value={employee.emergencyContactPhone} /></div>
        </section>
        <section className="employee-detail-panel"><div className="employee-detail-heading"><div><span className="panel-kicker">PROFESSIONAL</span><h2>Work information</h2></div></div>
          <div className="employee-info-grid"><Info label="Employee ID" value={employee.employeeId} /><Info label="Department" value={employee.department} />
            <Info label="Designation" value={employee.designation} /><Info label="Work location" value={employee.workLocation} />
            <Info label="Joining date" value={new Date(employee.joiningDate).toLocaleDateString()} /><Info label="Employment type" value={label(employee.employmentType)} />
            <Info label="Status" value={label(employee.employmentStatus)} />{employee.salaryAmount !== undefined && <Info label="Annual salary" value={`${employee.salaryCurrency} ${employee.salaryAmount ?? '—'}`} />}</div>
        </section>
      </div>
      {(canManage || isSelf) && <EmployeeDocumentsPanel employeeId={employee.id} canUpload={canManage || isSelf} canManage={canManage} />}
    </>}
  </DashboardShell>;
}
