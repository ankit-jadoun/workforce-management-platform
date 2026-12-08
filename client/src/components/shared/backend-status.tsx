'use client';

import { useEffect, useState } from 'react';
import { getApiHealth } from '@/services/api-client';

type Status = 'checking' | 'connected' | 'degraded' | 'offline';

const statusLabels: Record<Status, string> = {
  checking: 'CONNECTING TO API',
  connected: 'API + DATABASE READY',
  degraded: 'API READY · DATABASE OFFLINE',
  offline: 'API NOT RUNNING',
};

export function BackendStatus() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    getApiHealth().then((health) => {
      if (!health) setStatus('offline');
      else setStatus(health.status === 'ok' ? 'connected' : 'degraded');
    });
  }, []);

  return (
    <div className={`nav-note connection-${status}`} aria-live="polite">
      <span className="status-dot" /> {statusLabels[status]}
    </div>
  );
}
