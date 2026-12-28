import { useEffect, useState } from 'react';
import { SIGNATURES, type SignatureItem } from '../data/signatures.ts';
import { SIGNATURE_META } from '../data/roasteryData.ts';
import { calculateWholesaleGst } from '../utils/gst.ts';

export interface BagLineItem {
  id: string;
  itemId: SignatureItem['id'];
  title: string;
  variant: string;
  unitPriceInr: number;
  qty: number;
  imageUrl: string;
}

export function PickupBagDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onAddSuggested,
  onClear,
}: {
  open: boolean;
  items: BagLineItem[];
  onClose: () => void;
  onUpdateQty: (lineId: string, delta: number) => void;
  onAddSuggested: (item: SignatureItem) => void;
  onClear: () => void;
}) {
  const [pickupSlot, setPickupSlot] = useState('Ready in 15 min · SBR Counter');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'dine-in'>('pickup');
  const [guestName, setGuestName] = useState('');
  const [orderToken, setOrderToken] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const gstSummary = calculateWholesaleGst(
    items.map((line) => ({
      id: line.id,
      sku: line.itemId,
      description: `${line.title} (${line.variant})`,
      hsnCode: '0901',
      quantity: line.qty,
      unit: 'item',
      unitPriceInr: line.unitPriceInr,
      gstRatePercent: 5,
    })),
    '24',
    '24'
  );

  // Contextual pairing suggestion inspired by Subko / Verve
  const lastItem = items[items.length - 1];
  const suggestedId = lastItem ? SIGNATURE_META[lastItem.itemId]?.pairWithId : 'pistachio-cardamom-tart';
  const suggested =
    SIGNATURES.find((s) => s.id === suggestedId && !items.some((i) => i.itemId === s.id)) ??
    SIGNATURES.find((s) => !items.some((i) => i.itemId === s.id)) ??
    null;

  const handlePlaceOrder = () => {
    if (!items.length) return;
    const code = `KR-${String(Math.floor(100 + Math.random() * 899))}`;
    setOrderToken(code);
    onClear();
  };

  return (
    <div
      className="k-drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Counter Pickup Bag"
    >
      <aside className="k-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="k-drawer-head">
          <div>
            <h2>Counter Bag</h2>
            <p style={{ fontSize: 12, opacity: 0.7 }}>
              Sindhu Bhavan Road · Demo Order-Ahead Preview
            </p>
          </div>
          <button type="button" className="k-drawer-close" onClick={onClose}>
            CLOSE
          </button>
        </div>

        <div className="k-drawer-body">
          {orderToken ? (
            <div className="k-panel" style={{ textAlign: 'center', gap: 12 }}>
              <div style={{ fontSize: 11, letterSpacing: '0.24em', color: 'var(--gold-m)' }}>
                DEMO ORDER QUEUED
              </div>
              <div style={{ fontFamily: 'var(--serif)', fontSize: 48, letterSpacing: '0.1em' }}>
                {orderToken}
              </div>
              <p>
                {fulfillment === 'pickup' ? `Counter pickup · ${pickupSlot}` : 'Prepared for Tasting Counter table'}
                {guestName.trim() ? ` · For ${guestName.trim()}` : ''}
              </p>
              <p style={{ fontSize: 12, opacity: 0.7 }}>
                Demo preview only — no payment was processed.
              </p>
              <button type="button" className="k-action ghost" onClick={() => setOrderToken(null)}>
                Start Another Order
              </button>
            </div>
          ) : null}

          {!orderToken && items.length === 0 ? (
            <div className="k-panel" style={{ textAlign: 'center', padding: 28 }}>
              <p>Your counter bag is empty.</p>
              <p style={{ opacity: 0.7, fontSize: 12 }}>
                Add a pour-over, espresso, tart, sourdough loaf, or Basque cake from the slider or menu.
              </p>
            </div>
          ) : null}

          {items.map((line) => (
            <div key={line.id} className="k-panel">
              <div className="k-row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img
                    src={line.imageUrl}
                    alt=""
                    style={{ width: 52, height: 52, objectFit: 'contain' }}
                  />
                  <div>
                    <strong>{line.title}</strong>
                    <div style={{ fontSize: 12, opacity: 0.72 }}>{line.variant}</div>
                    <div style={{ fontSize: 12 }}>₹{line.unitPriceInr} each</div>
                  </div>
                </div>
                <div className="k-row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="k-tab"
                    aria-label={`Decrease quantity of ${line.title}`}
                    onClick={() => onUpdateQty(line.id, -1)}
                  >
                    −
                  </button>
                  <strong style={{ minWidth: 18, textAlign: 'center' }}>{line.qty}</strong>
                  <button
                    type="button"
                    className="k-tab"
                    aria-label={`Increase quantity of ${line.title}`}
                    onClick={() => onUpdateQty(line.id, 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}

          {suggested ? (
            <div className="k-panel" style={{ background: 'rgba(168, 130, 60, 0.08)' }}>
              <div style={{ fontSize: 11, letterSpacing: '0.2em', color: 'var(--gold-m)' }}>
                BARISTA PAIRING
              </div>
              <div className="k-row" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <img
                    src={suggested.itemUrl}
                    alt=""
                    style={{ width: 42, height: 42, objectFit: 'contain' }}
                  />
                  <div>
                    <strong>{suggested.shortTitle}</strong>
                    <div style={{ fontSize: 12, opacity: 0.75 }}>₹{suggested.priceInr} · {suggested.tagline}</div>
                  </div>
                </div>
                <button type="button" className="k-tab" onClick={() => onAddSuggested(suggested)}>
                  + Add
                </button>
              </div>
            </div>
          ) : null}

          {items.length > 0 ? (
            <div className="k-panel">
              <div className="k-row">
                <button
                  type="button"
                  className={`k-tab ${fulfillment === 'pickup' ? 'on' : ''}`}
                  onClick={() => setFulfillment('pickup')}
                >
                  Order Ahead Pickup
                </button>
                <button
                  type="button"
                  className={`k-tab ${fulfillment === 'dine-in' ? 'on' : ''}`}
                  onClick={() => setFulfillment('dine-in')}
                >
                  Serve at Counter
                </button>
              </div>

              {fulfillment === 'pickup' ? (
                <label className="k-field">
                  Pickup Window
                  <select value={pickupSlot} onChange={(e) => setPickupSlot(e.target.value)}>
                    <option>Ready in 15 min · SBR Counter</option>
                    <option>In 30 min · Express Shelf</option>
                    <option>Today 5:00 PM · Warm Bakehouse Drop</option>
                  </select>
                </label>
              ) : null}

              <label className="k-field">
                Name on Cup / Box
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Optional"
                />
              </label>

              <div style={{ borderTop: '1px solid rgba(42,18,16,0.14)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="k-row" style={{ justifyContent: 'space-between' }}>
                  <span>Subtotal</span>
                  <span>₹{gstSummary.taxableTotalInr.toFixed(2)}</span>
                </div>
                <div className="k-row" style={{ justifyContent: 'space-between', opacity: 0.78 }}>
                  <span>CGST (2.5%) + SGST (2.5%)</span>
                  <span>₹{gstSummary.taxTotalInr.toFixed(2)}</span>
                </div>
                <div className="k-row" style={{ justifyContent: 'space-between', fontWeight: 500, fontSize: 16 }}>
                  <span>Total Payable</span>
                  <span>₹{gstSummary.grandTotalInr.toFixed(2)}</span>
                </div>
              </div>

              <button type="button" className="k-action" onClick={handlePlaceOrder}>
                Generate Demo Pickup Token
              </button>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
