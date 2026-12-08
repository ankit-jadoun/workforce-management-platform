'use client';

import { useState, type ChangeEvent } from 'react';
import { Camera } from 'lucide-react';
import { uploadEmployeePhoto } from '@/services/employee-api';

export function EmployeePhotoControl({ employeeId, onSaved }: { employeeId: string; onSaved: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true); setError('');
    try { await uploadEmployeePhoto(employeeId, file); onSaved(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this profile photo.'); }
    finally { setBusy(false); input.value = ''; }
  }

  return <label className="employee-photo-control"><Camera size={14} /> {busy ? 'Saving photo…' : 'Change photo'}
    <input type="file" accept="image/jpeg,image/png" onChange={(event) => void selectPhoto(event)} disabled={busy} />
    {error && <span role="alert">{error}</span>}
  </label>;
}
