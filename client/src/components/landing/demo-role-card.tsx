'use client';

import { useState } from 'react';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  Copy,
  Eye,
  EyeOff,
  ShieldCheck,
  UsersRound,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { DemoRole } from './demo-access-data';

const roleIcons: Record<DemoRole['id'], LucideIcon> = {
  super_admin: ShieldCheck,
  hr_manager: UsersRound,
  team_manager: BriefcaseBusiness,
  employee: UserRound,
};

export function DemoRoleCard({ role, busy, error, onLogin }: {
  role: DemoRole;
  busy: boolean;
  error: string;
  onLogin: () => void;
}) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [copied, setCopied] = useState('');
  const Icon = roleIcons[role.id];

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(`${label} copied`);
    } catch {
      setCopied('Copy is unavailable here. Select the field and copy it manually.');
    }
  }

  return (
    <article className="demo-role-card">
      <div className="demo-role-heading">
        <span className="demo-role-icon"><Icon size={19} /></span>
        <span className="demo-role-access">ROLE ACCESS</span>
      </div>
      <h3>{role.title}</h3>
      <p className="demo-role-use-case">{role.useCase}</p>
      <ul className="demo-capabilities">
        {role.capabilities.map((capability) => <li key={capability}>{capability}</li>)}
      </ul>
      <div className="demo-credentials">
        <label className="demo-credential-field">
          <span>Email</span>
          <span className="demo-credential-control">
            <input value={role.email} readOnly aria-label={`${role.title} demo email`} />
            <button type="button" onClick={() => void copy(role.email, 'Email')} aria-label={`Copy ${role.title} email`}>
              {copied === 'Email copied' ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </span>
        </label>
        <label className="demo-credential-field">
          <span>Password</span>
          <span className="demo-credential-control">
            <input value={role.password} type={passwordVisible ? 'text' : 'password'} readOnly aria-label={`${role.title} demo password`} />
            <button type="button" onClick={() => setPasswordVisible((value) => !value)} aria-label={`${passwordVisible ? 'Hide' : 'Show'} ${role.title} password`}>
              {passwordVisible ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button type="button" onClick={() => void copy(role.password, 'Password')} aria-label={`Copy ${role.title} password`}>
              {copied === 'Password copied' ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </span>
        </label>
      </div>
      {copied && <p className="demo-card-feedback" aria-live="polite">{copied}</p>}
      {error && <p className="demo-card-error" role="alert">{error}</p>}
      <button className="demo-login-button" type="button" onClick={onLogin} disabled={busy}>
        {busy ? 'Signing in…' : `Login as ${role.title}`} <ArrowUpRight size={15} />
      </button>
    </article>
  );
}
