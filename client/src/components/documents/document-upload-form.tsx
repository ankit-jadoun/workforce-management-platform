'use client';

import { useState, type FormEvent } from 'react';
import { Upload } from 'lucide-react';
import { documentCategories, uploadEmployeeDocument, type DocumentCategory } from '@/services/employee-api';
import { AuthAlert } from '@/components/auth/auth-alert';

const personalCategories: DocumentCategory[] = ['resume', 'identity_aadhaar', 'tax_pan', 'other'];

export function DocumentUploadForm({ employeeId, canManage, onUploaded }: { employeeId: string; canManage: boolean; onUploaded: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const file = values.get('document');
    if (!(file instanceof File) || !file.size) { setError('Choose a PDF, JPEG, or PNG file.'); return; }
    setBusy(true); setError('');
    try {
      await uploadEmployeeDocument(employeeId, file, values.get('category') as DocumentCategory);
      form.reset(); onUploaded();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not upload this document.'); }
    finally { setBusy(false); }
  }

  return <div className="document-upload-card">
    <div><span className="panel-kicker">PRIVATE STORAGE</span><h2>Add a document</h2><p>PDF, JPEG, or PNG · up to 5 MB</p></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form onSubmit={upload}>
      <label><span>Document type</span><select name="category" defaultValue="other">
        {documentCategories.filter((item) => canManage || personalCategories.includes(item.value)).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select></label>
      <label className="document-file-picker"><Upload size={16} /><span>Select a file</span><input type="file" name="document" accept="application/pdf,image/jpeg,image/png" /></label>
      <button className="dashboard-primary-link" type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Upload document'}</button>
    </form>
  </div>;
}
