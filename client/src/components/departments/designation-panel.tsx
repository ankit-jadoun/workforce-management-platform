'use client';

import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { archiveDesignation, createDesignation, getDepartment, updateDesignation, type DepartmentDetails } from '@/services/department-api';

export function DesignationPanel({ details, onSaved }: { details: DepartmentDetails; onSaved: (value: DepartmentDetails) => void }) {
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editingName, setEditingName] = useState('');

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try { onSaved(await createDesignation(details.department.id, values)); form.reset(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not add this designation.'); }
  }

  async function save(id: string) {
    try { onSaved(await updateDesignation(details.department.id, id, { name: editingName })); setEditingId(''); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this designation.'); }
  }

  async function remove(id: string) {
    if (!window.confirm('Archive this designation? Reassign its employees first.')) return;
    try { await archiveDesignation(details.department.id, id); onSaved(await getDepartment(details.department.id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not archive this designation.'); }
  }

  return <section className="department-panel">
    <div className="department-panel-heading"><div><span className="department-panel-kicker">ROLE STRUCTURE</span><h2>Designations <small>{details.designations.length}</small></h2></div></div>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <form className="department-inline-form" onSubmit={create}><label>Designation<input name="name" minLength={2} maxLength={80} placeholder="e.g. People Partner" required /></label><button className="dashboard-primary-link"><Plus size={14} /> Add title</button></form>
    {details.designations.length ? <ul className="designation-list">{details.designations.map((item) => <li key={item.id}>
      {editingId === item.id ? <><input aria-label="Designation name" value={editingName} onChange={(event) => setEditingName(event.target.value)} /><button type="button" onClick={() => void save(item.id)}>Save</button><button type="button" onClick={() => setEditingId('')}>Cancel</button></>
        : <><span><strong>{item.name}</strong><small>{item.description || 'Department role'}</small></span><button type="button" aria-label={`Edit ${item.name}`} onClick={() => { setEditingId(item.id); setEditingName(item.name); }}><Pencil size={14} /></button><button type="button" aria-label={`Archive ${item.name}`} onClick={() => void remove(item.id)}><Trash2 size={14} /></button></>}
    </li>)}</ul> : <p className="department-muted">Add designations to organize work within this department.</p>}
  </section>;
}
