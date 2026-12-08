'use client';

import { Download, FileText, Trash2 } from 'lucide-react';
import { documentCategories, deleteEmployeeDocument, downloadEmployeeDocument, type DocumentRecord } from '@/services/employee-api';

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}

export function DocumentRow({ item, onError, onDeleted }: { item: DocumentRecord; onError: (message: string) => void; onDeleted: () => void }) {
  const category = documentCategories.find((entry) => entry.value === item.category)?.label ?? 'Other';
  async function download() {
    try { saveFile(await downloadEmployeeDocument(item.downloadUrl), item.name); }
    catch (reason) { onError(reason instanceof Error ? reason.message : 'Could not download this file.'); }
  }
  async function remove() {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    try { await deleteEmployeeDocument(item.employeeId, item.id); onDeleted(); }
    catch (reason) { onError(reason instanceof Error ? reason.message : 'Could not delete this file.'); }
  }

  return <article className="document-row">
    <span className="document-file-icon"><FileText size={16} /></span>
    <div className="document-row-name"><strong>{item.name}</strong><small>{category} · {(item.size / 1024).toFixed(0)} KB · {new Date(item.uploadedAt).toLocaleDateString()}</small></div>
    <div className="document-owner"><strong>{item.employeeName}</strong><small>{item.employeeNumber}</small></div>
    <div className="document-row-actions">
      <button type="button" onClick={() => void download()} aria-label={`Download ${item.name}`} title="Download"><Download size={15} /></button>
      {item.canDelete && <button type="button" onClick={() => void remove()} aria-label={`Delete ${item.name}`} title="Delete"><Trash2 size={14} /></button>}
    </div>
  </article>;
}
