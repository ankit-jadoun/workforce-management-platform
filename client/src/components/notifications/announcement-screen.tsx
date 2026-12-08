'use client';

import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { useAuth } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { getAnnouncements, type Announcement } from '@/services/notification-api';
import { AnnouncementComposer } from './announcement-composer';
import { AnnouncementList } from './announcement-list';

export function AnnouncementScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<Announcement[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const canPublish = user?.role === 'super_admin' || user?.role === 'hr_manager';
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let current = true;
    getAnnouncements().then((result) => { if (current) { setItems(result.announcements); setError(''); } })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load announcements.'); });
    return () => { current = false; };
  }, [refresh, userId]);
  function markRead(id: string) { setItems((current) => current.map((item) => item.id === id ? { ...item, isRead: true } : item)); }

  if (!user) return null;
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Announcements">
    <section className="announcement-page-heading"><div><span className="dashboard-eyebrow"><i /> PEOPLE OPERATIONS</span>
      <h1>Announcements</h1><p>Company updates and messages chosen for your role.</p></div><span className="announcement-heading-icon"><Megaphone size={18} /></span></section>
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    <div className={`announcement-layout${canPublish ? ' has-composer' : ''}`}>
      <AnnouncementList items={items} onRead={markRead} />
      {canPublish && <AnnouncementComposer onPublished={() => setRefresh((value) => value + 1)} />}
    </div>
  </DashboardShell>;
}
