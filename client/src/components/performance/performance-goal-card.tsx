'use client';

import { useState } from 'react';
import { Target, Trash2 } from 'lucide-react';
import { deleteGoal, updateGoal, type PerformanceGoal } from '@/services/performance-api';

const categoryName: Record<PerformanceGoal['category'], string> = {
  delivery: 'Delivery', quality: 'Quality', growth: 'Growth', collaboration: 'Collaboration', leadership: 'Leadership', other: 'Other',
};

export function PerformanceGoalCard({ goal, onChanged }: { goal: PerformanceGoal; onChanged: () => void }) {
  const [progress, setProgress] = useState(goal.progress);
  const [status, setStatus] = useState(goal.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    setBusy(true); setError('');
    try { await updateGoal(goal.id, { progress, status }); onChanged(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update goal progress.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!window.confirm(`Remove the goal “${goal.title}”?`)) return;
    setBusy(true);
    try { await deleteGoal(goal.id); onChanged(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not remove this goal.'); }
    finally { setBusy(false); }
  }

  return <article className="performance-goal-card">
    <div className="performance-goal-top"><span className="performance-icon"><Target size={16} /></span><div><span className="panel-kicker">{categoryName[goal.category]} · {goal.employeeNumber}</span><h3>{goal.title}</h3></div>
      <span className={`performance-status status-${goal.status}`}>{goal.status.replaceAll('_', ' ')}</span>
      {goal.canManageDetails && <button className="performance-delete" type="button" aria-label={`Delete ${goal.title}`} onClick={() => void remove()} disabled={busy}><Trash2 size={14} /></button>}
    </div>
    {goal.description && <p className="performance-description">{goal.description}</p>}
    <div className="performance-goal-meta"><span>{goal.employeeName}</span><span>Due {new Date(`${goal.targetDate.slice(0, 10)}T00:00:00`).toLocaleDateString()}</span></div>
    <div className="performance-progress-label"><span>Progress</span><strong>{progress}%</strong></div>
    <div className="performance-progress-track"><span style={{ width: `${progress}%` }} /></div>
    {goal.canEditProgress && <div className="performance-progress-controls"><input aria-label="Goal progress" type="range" min="0" max="100" step="5" value={progress} onChange={(event) => setProgress(Number(event.target.value))} />
      <select aria-label="Goal status" value={status} onChange={(event) => setStatus(event.target.value as PerformanceGoal['status'])}>{['not_started', 'in_progress', 'at_risk', 'completed', 'paused'].map((item) => <option value={item} key={item}>{item.replaceAll('_', ' ')}</option>)}</select>
      {(progress !== goal.progress || status !== goal.status) && <button type="button" onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save progress'}</button>}
    </div>}
    {goal.kpis.length > 0 && <div className="performance-kpi-list">{goal.kpis.map((kpi) => <div key={kpi._id ?? kpi.name}><span>{kpi.name}</span><strong>{kpi.actual}{kpi.unit ? ` ${kpi.unit}` : ''} <small>/ {kpi.target}{kpi.unit ? ` ${kpi.unit}` : ''}</small></strong></div>)}</div>}
    {error && <p className="performance-inline-error" role="alert">{error}</p>}
  </article>;
}
