'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { DocumentRow } from './document-row';
import { DocumentUploadForm } from './document-upload-form';
import { documentCategories, getDocuments, getEmployees, getMyEmployee, roleAllowsEmployeeManagement, type DocumentRecord, type Employee, type DocumentCategory } from '@/services/employee-api';

export function DocumentsScreen() {
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [uploadTarget, setUploadTarget] = useState('');
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const canManage = user ? roleAllowsEmployeeManagement(user.role) : false;

  useEffect(() => {
    if (!user) return;
    let current = true;
    if (canManage) {
      getEmployees({ page: 1, pageSize: 100, sortBy: 'fullName', sortOrder: 'asc' })
        .then((result) => { if (current) setEmployees(result.employees); })
        .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load employees.'); });
    } else {
      getMyEmployee().then((result) => { if (current) setEmployee(result.employee); })
        .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load your employee profile.'); });
    }
    return () => { current = false; };
  }, [user, canManage]);

  const refresh = useCallback(() => setReload((value) => value + 1), []);
  useEffect(() => {
    if (!user) return;
    let current = true;
    getDocuments({ page, pageSize: 50, ...(category ? { category: category as DocumentCategory } : {}), ...(selectedEmployee ? { employeeId: selectedEmployee } : {}) })
      .then((result) => { if (current) { setDocuments(result.documents); setTotal(result.pagination.total); setError(''); } })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load documents.'); });
    return () => { current = false; };
  }, [user, canManage, category, selectedEmployee, page, reload]);

  if (!user) return null;
  const uploadEmployeeId = canManage ? uploadTarget || employees[0]?.id || '' : employee?.id ?? '';
  const visibleDocuments = documents.filter((item) => `${item.name} ${item.employeeName} ${item.employeeNumber}`.toLowerCase().includes(search.toLowerCase()));
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Documents">
    <section className="employee-page-heading">
      <div><span className="dashboard-eyebrow"><i /> SECURE FILES</span><h1>Documents</h1><p>Private employee records in one organized place.</p></div>
    </section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {canManage && <label className="documents-upload-target"><span>Upload documents for</span><select value={uploadEmployeeId} onChange={(event) => setUploadTarget(event.target.value)}><option value="">Select an employee</option>
      {employees.map((item) => <option value={item.id} key={item.id}>{item.fullName} · {item.employeeId}</option>)}</select></label>}
    {uploadEmployeeId && <DocumentUploadForm employeeId={uploadEmployeeId} canManage={canManage} onUploaded={refresh} />}
    <section className="documents-panel">
      <div className="documents-panel-heading"><div><span className="panel-kicker">DOCUMENT LIBRARY</span><h2>{canManage ? 'Organization files' : 'My files'}</h2></div><strong>{total} files</strong></div>
      <div className="documents-filters">
        <label className="documents-search"><Search size={15} /><input aria-label="Search documents" placeholder="Search files or people" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label><span>Category</span><select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">All categories</option>{documentCategories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
        {canManage && <label><span>Employee</span><select value={selectedEmployee} onChange={(event) => { setSelectedEmployee(event.target.value); setPage(1); }}><option value="">All employees</option>{employees.map((item) => <option value={item.id} key={item.id}>{item.fullName} · {item.employeeId}</option>)}</select></label>}
      </div>
      <div className="document-list">
        {visibleDocuments.map((item: DocumentRecord) => <DocumentRow key={item.id} item={item} onError={setError} onDeleted={refresh} />)}
        {!documents.length && <p className="employee-detail-empty">No documents match these filters.</p>}
        {documents.length > 0 && !visibleDocuments.length && <p className="employee-detail-empty">No files match your search.</p>}
      </div>
      <div className="employee-pagination"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page}</span><button disabled={documents.length < 50 || page * 50 >= total} onClick={() => setPage((value) => value + 1)}>Next</button></div>
    </section>
  </DashboardShell>;
}
