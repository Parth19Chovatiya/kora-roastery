import { useEffect, useState } from 'react';
import { SIGNATURES } from '../data/signatures.ts';
import type { KoraCmsState } from '../lib/cmsStore.ts';
import { getNotificationLog, type NotificationLogEntry } from '../lib/notificationAdapter.ts';

export function OwnerCmsPanel({
  cms,
  onUpdateCms,
  onResetCms,
}: {
  cms: KoraCmsState;
  onUpdateCms: (next: KoraCmsState) => void;
  onResetCms: () => void;
}) {
  const [notifications, setNotifications] = useState<NotificationLogEntry[]>([]);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  useEffect(() => {
    setNotifications(getNotificationLog());
  }, [cms.orders.length]);

  const toggleSoldOut = (itemId: string) => {
    const prev = cms.items[itemId] ?? {};
    onUpdateCms({
      ...cms,
      items: {
        ...cms.items,
        [itemId]: { ...prev, soldOut: !prev.soldOut },
      },
    });
  };

  const updatePrice = (itemId: string, rawVal: string) => {
    const num = Number(rawVal);
    if (!Number.isFinite(num) || num <= 0) return;
    const prev = cms.items[itemId] ?? {};
    onUpdateCms({
      ...cms,
      items: {
        ...cms.items,
        [itemId]: { ...prev, priceInr: Math.round(num) },
      },
    });
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      cms,
      notifications: getNotificationLog(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kora-roastery-cms-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { cms?: KoraCmsState };
      if (!parsed.cms || typeof parsed.cms.bannerText !== 'string') {
        setImportStatus('Invalid backup file format.');
        return;
      }
      onUpdateCms(parsed.cms);
      setImportStatus('Backup restored successfully.');
    } catch {
      setImportStatus('Could not parse backup JSON.');
    }
  };

  return (
    <>
      <div className="k-panel">
        <div className="k-row" style={{ justifyContent: 'space-between' }}>
          <h3>Announcement Banner</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <input
              type="checkbox"
              checked={cms.bannerEnabled}
              onChange={(e) => onUpdateCms({ ...cms, bannerEnabled: e.target.checked })}
            />
            Visible on Site
          </label>
        </div>
        <label className="k-field">
          Banner Message (updates live above the hero &amp; menu)
          <input
            value={cms.bannerText}
            onChange={(e) => onUpdateCms({ ...cms, bannerText: e.target.value })}
          />
        </label>
      </div>

      <div className="k-panel">
        <h3>Menu Availability &amp; Live Pricing</h3>
        <p style={{ fontSize: 12, opacity: 0.72 }}>
          Changes apply instantly across the Signature Slider, Flavor Matchmaker, Menu &amp; Counter Bag.
        </p>
        {SIGNATURES.map((item) => {
          const ov = cms.items[item.id];
          const livePrice = ov?.priceInr && ov.priceInr > 0 ? ov.priceInr : item.priceInr;
          const soldOut = Boolean(ov?.soldOut);
          return (
            <div
              key={item.id}
              className="k-row"
              style={{
                justifyContent: 'space-between',
                borderTop: '1px solid rgba(42,18,16,0.1)',
                paddingTop: 8,
              }}
            >
              <div>
                <strong>{item.shortTitle}</strong>
                <div style={{ fontSize: 11, opacity: 0.68 }}>
                  {soldOut ? 'Sold Out (add disabled)' : 'In Stock'}
                </div>
              </div>
              <div className="k-row" style={{ gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                  ₹
                  <input
                    type="number"
                    min={10}
                    style={{
                      width: 72,
                      padding: '5px 7px',
                      border: '1px solid rgba(42,18,16,0.24)',
                      background: '#fffdf9',
                    }}
                    value={livePrice}
                    onChange={(e) => updatePrice(item.id, e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className={`k-tab ${soldOut ? 'on' : ''}`}
                  onClick={() => toggleSoldOut(item.id)}
                >
                  {soldOut ? 'Restock' : 'Mark Sold Out'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="k-panel">
        <h3>Pickup Orders History ({cms.orders.length})</h3>
        {cms.orders.length === 0 ? (
          <p style={{ opacity: 0.68 }}>No checkout orders yet in this browser.</p>
        ) : (
          <ul>
            {cms.orders.slice(0, 8).map((ord) => (
              <li key={ord.id}>
                <strong className="k-mono">{ord.tokenCode}</strong> · ₹{ord.totalInr.toFixed(2)} ({ord.paymentMethod.toUpperCase()}) · {ord.items.reduce((s, i) => s + i.qty, 0)} item(s) · {ord.mode}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="k-panel">
        <h3>WhatsApp / Email Alert Log ({notifications.length})</h3>
        {notifications.length === 0 ? (
          <p style={{ opacity: 0.68 }}>
            Alerts fire automatically via POST /api/notify when guests submit orders, bookings, or contact messages.
          </p>
        ) : (
          <ul>
            {notifications.slice(0, 8).map((n) => (
              <li key={n.id}>
                <strong>{n.event}</strong> ({n.mode}) — {n.summary}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="k-panel">
        <h3>Backup &amp; Restore</h3>
        {importStatus ? <div className="k-status-bar">{importStatus}</div> : null}
        <div className="k-row">
          <button type="button" className="k-action" onClick={handleExportBackup}>
            Export Backup JSON
          </button>
          <label className="k-action ghost" style={{ cursor: 'pointer' }}>
            Import JSON
            <input
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={(e) => void handleImportBackup(e.target.files?.[0])}
            />
          </label>
          <button type="button" className="k-action ghost" onClick={onResetCms}>
            Reset CMS Defaults
          </button>
        </div>
      </div>
    </>
  );
}
