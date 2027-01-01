import { useEffect, useState } from 'react';
import { SIGNATURE_META } from '../data/roasteryData.ts';
import type { SignatureItem } from '../data/signatures.ts';
import type { PickupOrderRecord } from '../lib/cmsStore.ts';
import { dispatchCafeNotification } from '../lib/notificationAdapter.ts';
import { createCheckoutOrder, type PaymentMethod } from '../lib/paymentAdapter.ts';
import { calculateWholesaleGst } from '../utils/gst.ts';
import { QrCanvas } from './QrCanvas.tsx';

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
  catalog,
  onClose,
  onUpdateQty,
  onAddSuggested,
  onOrderComplete,
  onClear,
}: {
  open: boolean;
  items: BagLineItem[];
  catalog: (SignatureItem & { soldOut: boolean })[];
  onClose: () => void;
  onUpdateQty: (lineId: string, delta: number) => void;
  onAddSuggested: (item: SignatureItem) => void;
  onOrderComplete: (order: PickupOrderRecord) => void;
  onClear: () => void;
}) {
  const [pickupSlot, setPickupSlot] = useState('Ready in 15 min · SBR Counter');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'dine-in'>('pickup');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<{
    order: PickupOrderRecord;
    upiUri: string;
    note: string;
  } | null>(null);
  const [showPrintReceipt, setShowPrintReceipt] = useState(false);

  // Capture-phase Escape closes nested print receipt first, then parent drawer
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        if (showPrintReceipt) {
          setShowPrintReceipt(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose, showPrintReceipt]);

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

  const lastItem = items[items.length - 1];
  const suggestedId = lastItem ? SIGNATURE_META[lastItem.itemId]?.pairWithId : 'pistachio-cardamom-tart';
  const suggested =
    catalog.find((s) => s.id === suggestedId && !s.soldOut && !items.some((i) => i.itemId === s.id)) ??
    catalog.find((s) => !s.soldOut && !items.some((i) => i.itemId === s.id)) ??
    null;

  const handlePlaceOrder = async () => {
    if (!items.length || processing) return;
    setProcessing(true);
    try {
      const orderRes = await createCheckoutOrder({
        amountInr: gstSummary.grandTotalInr,
        customerName: guestName.trim() || 'Walk-in Guest',
        customerContact: guestContact.trim() || 'Counter Pickup',
        method: paymentMethod,
        items: items.map((i) => ({
          title: i.title,
          variant: i.variant,
          qty: i.qty,
          unitPriceInr: i.unitPriceInr,
        })),
      });

      const orderRecord: PickupOrderRecord = {
        id: `ord-${Date.now()}`,
        tokenCode: orderRes.tokenCode,
        orderId: orderRes.orderId,
        fulfillment,
        pickupSlot,
        paymentMethod,
        guestName: guestName.trim() || 'Walk-in Guest',
        subtotalInr: gstSummary.taxableTotalInr,
        gstInr: gstSummary.taxTotalInr,
        totalInr: gstSummary.grandTotalInr,
        mode: orderRes.mode,
        items: items.map((i) => ({
          title: i.title,
          variant: i.variant,
          qty: i.qty,
          unitPriceInr: i.unitPriceInr,
        })),
        createdAt: new Date().toISOString(),
      };

      onOrderComplete(orderRecord);
      await dispatchCafeNotification(
        'pickup-order',
        `${orderRecord.tokenCode} · ₹${orderRecord.totalInr.toFixed(2)} (${paymentMethod.toUpperCase()}) for ${orderRecord.guestName}`,
        { orderId: orderRecord.orderId, items: orderRecord.items.length }
      );
      setReceipt({ order: orderRecord, upiUri: orderRes.upiUri, note: orderRes.note });
      onClear();
    } finally {
      setProcessing(false);
    }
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
              Sindhu Bhavan Road · UPI &amp; Razorpay Ready
            </p>
          </div>
          <button type="button" className="k-drawer-close" onClick={onClose}>
            CLOSE
          </button>
        </div>

        <div className="k-drawer-body">
          {receipt ? (
            <div className="k-panel" style={{ textAlign: 'center', gap: 12 }}>
              <div style={{ fontSize: 11, letterSpacing: '0.24em', color: 'var(--gold-m)' }}>
                {receipt.order.mode === 'live' ? 'ORDER CONFIRMED' : 'ORDER QUEUED · DEMO PREVIEW'}
              </div>
              <div style={{ fontFamily: 'var(--serif)', fontSize: 48, letterSpacing: '0.1em' }}>
                {receipt.order.tokenCode}
              </div>
              <p>
                <strong>₹{receipt.order.totalInr.toFixed(2)}</strong> · {receipt.order.paymentMethod.toUpperCase()} ·{' '}
                {receipt.order.fulfillment === 'pickup' ? receipt.order.pickupSlot : 'Counter table'}
              </p>
              {receipt.order.paymentMethod === 'upi' ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <QrCanvas value={receipt.upiUri} size={136} />
                  <small className="k-mono" style={{ opacity: 0.7 }}>
                    Demo UPI QR (kora-demo@upi)
                  </small>
                </div>
              ) : null}
              <p style={{ fontSize: 12, opacity: 0.72 }}>{receipt.note}</p>
              <div className="k-row" style={{ justifyContent: 'center' }}>
                <button type="button" className="k-action" onClick={() => setShowPrintReceipt(true)}>
                  View GST Receipt
                </button>
                <button type="button" className="k-action ghost" onClick={() => setReceipt(null)}>
                  New Order
                </button>
              </div>
            </div>
          ) : null}

          {!receipt && items.length === 0 ? (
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
                    <option>Today 4:30 PM · Warm Sourdough Drop</option>
                  </select>
                </label>
              ) : null}

              <div className="k-grid-2">
                <label className="k-field">
                  Name on Cup / Box
                  <input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Optional"
                  />
                </label>
                <label className="k-field">
                  WhatsApp / Email (for alert)
                  <input
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    placeholder="Optional"
                  />
                </label>
              </div>

              <div className="k-field">
                <span>Payment Method (Demo Preview)</span>
                <div className="k-row" style={{ marginTop: 4 }}>
                  {([
                    ['upi', 'UPI QR'],
                    ['razorpay', 'Razorpay / Card'],
                    ['counter', 'Pay at Counter'],
                  ] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`k-tab ${paymentMethod === id ? 'on' : ''}`}
                      onClick={() => setPaymentMethod(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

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

              <button type="button" className="k-action" disabled={processing} onClick={() => void handlePlaceOrder()}>
                {processing
                  ? 'Creating Order...'
                  : paymentMethod === 'upi'
                  ? 'Checkout via UPI QR'
                  : paymentMethod === 'razorpay'
                  ? 'Proceed to Razorpay (Demo)'
                  : 'Place Counter Order'}
              </button>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Nested Printable GST Receipt Modal (Esc closes only receipt, not parent drawer) */}
      {showPrintReceipt && receipt ? (
        <div
          className="k-drawer-backdrop"
          style={{ alignItems: 'center', justifyContent: 'center', zIndex: 95 }}
          onClick={(e) => {
            e.stopPropagation();
            setShowPrintReceipt(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Printable GST Receipt"
        >
          <div
            className="k-panel"
            style={{ width: 'min(420px, 92vw)', background: '#fffdf9', padding: 24, gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="k-row" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontFamily: 'var(--serif)', fontSize: 22 }}>Tax Invoice (Demo)</strong>
              <button type="button" className="k-tab" onClick={() => setShowPrintReceipt(false)}>
                Close
              </button>
            </div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Kora Roastery &amp; Bakehouse · Sindhu Bhavan Road, Ahmedabad<br />
              Order: <span className="k-mono">{receipt.order.orderId}</span> · Token: <strong>{receipt.order.tokenCode}</strong>
            </div>
            <ul style={{ listStyle: 'none', borderTop: '1px solid rgba(42,18,16,0.14)', borderBottom: '1px solid rgba(42,18,16,0.14)', padding: '10px 0' }}>
              {receipt.order.items.map((it) => (
                <li key={`${it.title}-${it.variant}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span>{it.qty}× {it.title} ({it.variant})</span>
                  <span>₹{(it.qty * it.unitPriceInr).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Taxable</span><span>₹{receipt.order.subtotalInr.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>CGST + SGST (5%)</span><span>₹{receipt.order.gstInr.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}><span>Total</span><span>₹{receipt.order.totalInr.toFixed(2)}</span></div>
            </div>
            <div className="k-row">
              <button type="button" className="k-action" onClick={() => window.print()}>
                Print / Save PDF
              </button>
              <small style={{ opacity: 0.65 }}>Esc closes receipt only</small>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
