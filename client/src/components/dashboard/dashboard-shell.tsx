'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, ChevronDown, LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import type { AuthRole } from '@/services/auth-api';
import { DashboardSidebar } from './dashboard-sidebar';
import { NotificationBell } from '@/components/notifications/notification-bell';

const roleLabels: Record<AuthRole, string> = {
  super_admin: 'Super Admin', hr_manager: 'HR Manager', team_manager: 'Team Manager', employee: 'Employee',
};

type Props = { name: string; role: AuthRole; children: ReactNode; sectionTitle?: string };

export function DashboardShell({ name, role, children, sectionTitle = 'Overview' }: Props) {
  const { logout } = useAuth();
  const router = useRouter();

  async function signOut() {
    await logout();
    router.replace('/login');
  }

  return (
    <div className="dashboard-app">
      <DashboardSidebar role={role} />
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{sectionTitle}</strong></div>
          <div className="topbar-actions">
            <span className="dashboard-topbar-role">{roleLabels[role]}</span>
            <NotificationBell />
            <Link className="topbar-profile" href="/workspace" aria-label="Open account settings">
              <span className="topbar-avatar">{name.charAt(0).toUpperCase()}</span>
              <span className="topbar-name">{name}</span><ChevronDown size={14} />
            </Link>
            <button className="dashboard-signout" type="button" aria-label="Sign out" onClick={() => void signOut()}><LogOut size={16} /></button>
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
        <footer className="dashboard-footer"><span>ONE WORKSPACE. EVERY TEAM.</span><Link href="/workspace">Account settings <ArrowUpRight size={13} /></Link></footer>
      </div>
    </div>
  );
}
