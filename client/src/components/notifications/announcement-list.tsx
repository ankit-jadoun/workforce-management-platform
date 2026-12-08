'use client';

import { useState } from 'react';
import { Check, Megaphone } from 'lucide-react';
import type { Announcement } from '@/services/notification-api';
import { markAnnouncementRead } from '@/services/notification-api';

const dateLabel = (value: string) => new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export function AnnouncementList({ items, onRead }: { items: Announcement[]; onRead: (id: string) => void }) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const visible = filter === 'unread' ? items.filter((item) => !item.isRead) : items;

  async function markRead(id: string) {
    setSaving(id);
    try { await markAnnouncementRead(id); onRead(id); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this announcement.'); }
    finally { setSaving(''); }
  }

  return <section className="announcement-list-panel">
    <header className="announcement-list-heading"><div><span className="notification-kicker">LATEST FROM YOUR TEAM</span><h2>Announcements</h2></div>
      <div className="announcement-filters" aria-label="Filter announcements">
        <button className={filter === 'all' ? 'active' : ''} type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
        <button className={filter === 'unread' ? 'active' : ''} type="button" aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>Unread</button>
      </div>
    </header>
    {error && <p className="notification-inline-error" role="alert">{error}</p>}
    {visible.length ? <div className="announcement-list">{visible.map((item) => <article className={`announcement-card${item.isRead ? '' : ' unread'}`} key={item.id}>
      <div className="announcement-card-icon"><Megaphone size={16} /></div><div className="announcement-card-copy">
        <div className="announcement-title-row"><h3>{item.title}</h3><span className={item.isRead ? 'announcement-status read' : 'announcement-status'}>{item.isRead ? 'Read' : 'New'}</span></div>
        <p>{item.body}</p><footer><span>By {item.authorName}</span><time>{dateLabel(item.publishedAt)}</time></footer>
      </div>{!item.isRead && <button className="announcement-mark-read" type="button" disabled={saving === item.id}
        onClick={() => void markRead(item.id)} aria-label={`Mark ${item.title} as read`}><Check size={15} /></button>}
    </article>)}</div> : <p className="announcement-empty">{filter === 'unread' ? 'You have no unread announcements.' : 'There are no announcements yet.'}</p>}
  </section>;
}
