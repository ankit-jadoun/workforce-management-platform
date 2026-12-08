import type { FormEvent } from 'react';
import type { EmployeeFilters } from '@/services/employee-api';

type Props = { filters: EmployeeFilters; includeArchived: boolean; onApply: (filters: EmployeeFilters) => void };

export function EmployeeFiltersBar({ filters, includeArchived, onApply }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onApply({
      search: String(values.get('search') ?? ''), department: String(values.get('department') ?? ''),
      designation: String(values.get('designation') ?? ''), workLocation: String(values.get('workLocation') ?? ''),
      employmentType: String(values.get('employmentType') ?? ''), employmentStatus: String(values.get('employmentStatus') ?? ''),
      sortBy: String(values.get('sortBy') ?? 'fullName'), sortOrder: String(values.get('sortOrder') ?? 'asc'),
      includeArchived, page: 1, pageSize: filters.pageSize ?? 10,
    });
  }

  return <form className="employee-filters" onSubmit={submit}>
    <label className="employee-filter-search"><span>Search people</span><input name="search" defaultValue={filters.search} placeholder="Name, email, or employee ID" /></label>
    <label><span>Department</span><input name="department" defaultValue={filters.department} placeholder="Any department" /></label>
    <label><span>Designation</span><input name="designation" defaultValue={filters.designation} placeholder="Any designation" /></label>
    <label><span>Location</span><input name="workLocation" defaultValue={filters.workLocation} placeholder="Any location" /></label>
    <label><span>Type</span><select name="employmentType" defaultValue={filters.employmentType ?? ''}>
      <option value="">Any type</option><option value="full_time">Full time</option><option value="part_time">Part time</option>
      <option value="contract">Contract</option><option value="intern">Intern</option>
    </select></label>
    <label><span>Status</span><select name="employmentStatus" defaultValue={filters.employmentStatus ?? ''}>
      <option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option>
      <option value="on_leave">On leave</option><option value="probation">Probation</option><option value="terminated">Terminated</option>
    </select></label>
    <label><span>Sort by</span><select name="sortBy" defaultValue={filters.sortBy ?? 'fullName'}>
      <option value="fullName">Name</option><option value="employeeId">Employee ID</option><option value="joiningDate">Join date</option>
    </select></label>
    <label><span>Order</span><select name="sortOrder" defaultValue={filters.sortOrder ?? 'asc'}>
      <option value="asc">Ascending</option><option value="desc">Descending</option>
    </select></label>
    <button className="employee-filter-submit" type="submit">Apply filters</button>
  </form>;
}
