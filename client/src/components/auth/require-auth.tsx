'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from './auth-provider';
import { AuthPageFrame } from './auth-page-frame';
import type { AuthRole } from '@/services/auth-api';

type Props = { children: ReactNode; roles?: AuthRole[] };

export function RequireAuth({ children, roles }: Props) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const roleAllowed = !roles || (user !== null && roles.includes(user.role));

  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(pathname || '/dashboard')}`);
    if (ready && user && !roleAllowed) router.replace('/forbidden');
  }, [ready, user, roleAllowed, router, pathname]);

  if (!ready || !user || !roleAllowed) {
    return <AuthPageFrame eyebrow="SECURE WORKSPACE" title="Checking your access" description="Confirming your session before we open your workspace."><div className="auth-loading" role="status">Please wait…</div></AuthPageFrame>;
  }
  return children;
}
