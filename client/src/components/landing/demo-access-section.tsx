'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { DemoRoleCard } from './demo-role-card';
import { demoRoles, type DemoRole } from './demo-access-data';

export function DemoAccessSection() {
  const { login, logout } = useAuth();
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<DemoRole['id'] | null>(null);
  const [failedRole, setFailedRole] = useState<DemoRole['id'] | null>(null);
  const [error, setError] = useState('');

  async function loginAs(role: DemoRole) {
    setBusyRole(role.id);
    setFailedRole(null);
    setError('');
    try {
      const user = await login(role.email, role.password);
      if (user.role !== role.id) {
        await logout();
        throw new Error('This demo account is configured with a different role.');
      }
      router.replace('/dashboard');
    } catch (reason) {
      setFailedRole(role.id);
      setError(reason instanceof Error ? reason.message : 'Unable to open this demo account. Please try again.');
    } finally {
      setBusyRole(null);
    }
  }

  return (
    <section className="demo-access-section" id="demo-access" aria-labelledby="demo-access-title">
      <div className="demo-section-heading">
        <span className="workforce-eyebrow">TRY THE REAL WORKFLOWS</span>
        <h2 id="demo-access-title">One platform, four ways to work.</h2>
        <p>Explore the platform through four different roles. Use the demo credentials to experience role-based permissions and workflows.</p>
      </div>
      <div className="demo-security-note">
        <ShieldAlert size={18} />
        <p><strong>Public demo-only accounts.</strong> This is a shared demo workspace; changes may be visible to other visitors. Please don’t enter private or confidential information.</p>
      </div>
      <div className="demo-role-grid">
        {demoRoles.map((role) => <DemoRoleCard key={role.id} role={role}
          busy={busyRole === role.id} error={failedRole === role.id ? error : ''}
          onLogin={() => void loginAs(role)} />)}
      </div>
    </section>
  );
}
