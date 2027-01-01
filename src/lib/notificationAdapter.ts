export type NotificationEventType =
  | 'contact-message'
  | 'booking-confirmed'
  | 'pickup-order'
  | 'wholesale-inquiry'
  | 'event-rsvp';

export interface NotificationLogEntry {
  id: string;
  event: NotificationEventType;
  channel: 'whatsapp+email';
  summary: string;
  mode: 'demo-preview' | 'live';
  timestamp: string;
}

const NOTIFY_LOG_KEY = 'kora_notification_log_v1';

function readLog(): NotificationLogEntry[] {
  try {
    const raw = window.localStorage.getItem(NOTIFY_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getNotificationLog(): NotificationLogEntry[] {
  if (typeof window === 'undefined') return [];
  return readLog();
}

export async function dispatchCafeNotification(
  event: NotificationEventType,
  summary: string,
  meta: Record<string, unknown> = {}
): Promise<NotificationLogEntry> {
  let mode: 'demo-preview' | 'live' = 'demo-preview';

  try {
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, summary, meta }),
    });
    if (res.ok) {
      const data = (await res.json()) as { mode?: 'demo-preview' | 'live' };
      if (data.mode === 'live') mode = 'live';
    }
  } catch {
    // Graceful local-demo fallback
  }

  const entry: NotificationLogEntry = {
    id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    event,
    channel: 'whatsapp+email',
    summary,
    mode,
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      const next = [entry, ...readLog()].slice(0, 40);
      window.localStorage.setItem(NOTIFY_LOG_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }

  return entry;
}
