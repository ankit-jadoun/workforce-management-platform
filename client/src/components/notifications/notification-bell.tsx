'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, LoaderCircle } from 'lucide-react';
import { io } from 'socket.io-client';
import { apiBaseUrl } from '@/services/auth-api';
import {
  getNotifications, markAllNotificationsRead, markNotificationRead,
  type NotificationItem,
} from '@/services/notification-api';
import { useAuth } from '@/components/auth/auth-provider';

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

export function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const liveUpdates = useRef<NotificationItem[]>([]);
  const seenIds = useRef(new Set<string>());

  useEffect(() => {
    if (!user) return;
    let current = true;
    liveUpdates.current = [];
    seenIds.current = new Set();
    getNotifications().then((result) => {
      if (!current) return;
      const arrivals = liveUpdates.current.filter((item) => !result.notifications.some((saved) => saved.id === item.id));
      seenIds.current = new Set([...result.notifications, ...arrivals].map((item) => item.id));
      liveUpdates.current = [];
      setItems([...arrivals, ...result.notifications].slice(0, 40));
      setUnread(result.unreadCount + arrivals.filter((item) => !item.readAt).length);
      setError('');
    }).catch((reason: unknown) => {
      if (current) setError(reason instanceof Error ? reason.message : 'Could not load notifications.');
    }).finally(() => { if (current) setLoading(false); });
    const socket = io(new URL(apiBaseUrl).origin, { path: '/api/socket.io', withCredentials: true });
    socket.on('notification:new', (item: NotificationItem) => {
      if (seenIds.current.has(item.id)) return;
      seenIds.current.add(item.id);
      liveUpdates.current = [item, ...liveUpdates.current].slice(0, 40);
      setItems((old) => [item, ...old.filter((notification) => notification.id !== item.id)].slice(0, 40));
      if (!item.readAt) setUnread((count) => count + 1);
    });
    return () => { current = false; socket.disconnect(); };
  }, [user]);

  async function markAllRead() {
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setItems((old) => old.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
      setUnread(0); setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update notifications.'); }
  }

  async function openNotification(item: NotificationItem) {
    if (!item.readAt) {
      try {
        const result = await markNotificationRead(item.id);
        setItems((old) => old.map((entry) => entry.id === item.id ? { ...entry, readAt: result.readAt } : entry));
        setUnread((count) => Math.max(0, count - 1));
      } catch { /* Navigation remains available if read status cannot be saved. */ }
    }
    setOpen(false);
    router.push(item.link.startsWith('/') && !item.link.startsWith('//') ? item.link : '/dashboard');
  }

  if (!user) return null;
  return <div className="notification-bell-wrap">
    <button className="notification-bell" type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
      aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Bell size={17} />{unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}
    </button>
    {open && <section className="notification-popover" aria-label="Notifications">
      <header><div><span className="notification-kicker">YOUR UPDATES</span><h2>Notifications</h2></div>
        <button type="button" onClick={() => void markAllRead()} disabled={!unread} aria-label="Mark all as read"><CheckCheck size={16} /></button></header>
      {error && <p className="notification-inline-error" role="alert">{error}</p>}
      {loading ? <p className="notification-empty"><LoaderCircle size={14} className="notification-spinner" /> Loading updates…</p> :
        items.length ? <div className="notification-list">{items.slice(0, 12).map((item) =>
          <button className={`notification-item${item.readAt ? '' : ' unread'}`} type="button" key={item.id} onClick={() => void openNotification(item)}>
            <span className="notification-dot" aria-hidden="true" /><span className="notification-item-copy"><strong>{item.title}</strong>
              <span>{item.body}</span><time>{dateLabel(item.createdAt)}</time></span>
          </button>)}</div> : <p className="notification-empty">You’re all caught up.</p>}
      <button type="button" className="notification-all-link" onClick={() => { setOpen(false); router.push('/announcements'); }}>View announcements</button>
    </section>}
  </div>;
}
