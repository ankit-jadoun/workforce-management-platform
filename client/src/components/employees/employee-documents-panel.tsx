'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { deleteEmployeeDocument, documentCategories, downloadEmployeeDocument, getEmployeeDocuments, uploadEmployeeDocument, type DocumentCategory, type EmployeeDocument } from '@/services/employee-api';

const personalCategories: DocumentCategory[] = ['resume', 'identity_aadhaar', 'tax_pan', 'other'];

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}

export function EmployeeDocumentsPanel({ employeeId, canUpload, canManage }: { employeeId: string; canUpload: boolean; canManage: boolean }) {
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let current = true;
    getEmployeeDocuments(employeeId).then((result) => { if (current) { setDocuments(result.documents); setError(''); } })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load documents.'); });
    return () => { current = false; };
  }, [employeeId, refresh]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const file = values.get('document');
    const category = values.get('category') as DocumentCategory;
    if (!(file instanceof File) || !file.size) { setError('Choose a PDF, JPEG, or PNG file.'); return; }
    setBusy(true); setError('');
    try { await uploadEmployeeDocument(employeeId, file, category); form.reset(); setRefresh((value) => value + 1); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not upload this document.'); }
    finally { setBusy(false); }
  }

  async function remove(item: EmployeeDocument) {
    try { await deleteEmployeeDocument(employeeId, item.id); setRefresh((value) => value + 1); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete this document.'); }
  }

  return <section className="employee-detail-panel" aria-labelledby="employee-documents-title">
    <div className="employee-detail-heading"><div><span className="panel-kicker">PRIVATE FILES</span><h2 id="employee-documents-title">Employee documents</h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {canUpload && <form className="employee-upload-form" onSubmit={upload}>
      <label className="employee-category-select"><span>Category</span><select name="category" defaultValue="other">
        {documentCategories.filter((item) => canManage || personalCategories.includes(item.value)).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select></label>
      <label className="employee-file-input"><Upload size={16} /><span>Choose a PDF, JPEG, or PNG</span><input type="file" name="document" accept="application/pdf,image/jpeg,image/png" /></label>
      <button className="employee-secondary-button" type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Upload file'}</button>
    </form>}
    <div className="employee-document-list">
      {documents.map((item) => <article className="employee-document-row" key={item.id}>
        <span className="employee-document-icon"><FileText size={16} /></span>
        <div><strong>{item.name}</strong><small>{documentCategories.find((category) => category.value === item.category)?.label ?? 'Other'} · {(item.size / 1024).toFixed(0)} KB · {new Date(item.uploadedAt).toLocaleDateString()}</small></div>
        <button type="button" title={`Download ${item.name}`} aria-label={`Download ${item.name}`} onClick={async () => {
          try { download(await downloadEmployeeDocument(item.downloadUrl), item.name); }
          catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not download this file.'); }
        }}><Download size={15} /></button>
        {item.canDelete && <button className="employee-document-delete" type="button" title={`Delete ${item.name}`} aria-label={`Delete ${item.name}`} onClick={() => void remove(item)}><Trash2 size={14} /></button>}
      </article>)}
      {!documents.length && <p className="employee-detail-empty">No documents uploaded yet.</p>}
    </div>
  </section>;
}
