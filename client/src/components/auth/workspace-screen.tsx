'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, LogOut, ShieldCheck, UsersRound } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { useAuth } from './auth-provider';
import { AccessPanel } from './access-panel';
import { SecurityPanel } from './security-panel';
import type { AuthRole } from '@/services/auth-api';

const roleNames: Record<AuthRole, string> = {
  super_admin: 'Super Admin', hr_manager: 'HR Manager',
  team_manager: 'Team Manager', employee: 'Employee',
};

export function WorkspaceScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;

  async function signOut() {
    await logout();
    router.replace('/login');
  }

  return (
    <main className="workspace-page">
      <header className="workspace-nav"><BrandMark /><div className="workspace-user"><span>{user.fullName}</span><Link className="workspace-overview-link" href="/dashboard"><LayoutDashboard size={15} /> Overview</Link><button className="signout-button" onClick={() => void signOut()}><LogOut size={16} /> Sign out</button></div></header>
      <div className="workspace-content">
        <div className="workspace-intro"><div className="eyebrow"><ShieldCheck size={14} /> ACCESS CONFIRMED</div><h1>Your workspace is ready.</h1><p>Your account is verified and your role permissions are active.</p></div>
        <section className="identity-card"><span className="identity-icon"><UsersRound size={21} /></span><div><span className="panel-kicker">SIGNED IN AS</span><h2>{user.fullName}</h2><p>{user.email}</p></div><span className="role-pill">{roleNames[user.role]}</span></section>
        {['super_admin', 'hr_manager'].includes(user.role) && <AccessPanel actor={user} />}
        <SecurityPanel />
      </div>
    </main>
  );
}
