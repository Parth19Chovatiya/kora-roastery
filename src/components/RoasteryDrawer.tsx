import { useEffect, useState, type FormEvent } from 'react';
import type { DrawerTabId } from '../data/signatures.ts';
import { useBaristaStudio } from '../hooks/useBaristaStudio.ts';
import { useBookings } from '../hooks/useBookings.ts';
import { useBrewTimer } from '../hooks/useBrewTimer.ts';
import { useLiveFloor } from '../hooks/useLiveFloor.ts';
import { useMemberPass } from '../hooks/useMemberPass.ts';
import { useWalkthrough } from '../hooks/useWalkthrough.ts';
import { useWholesaleLedger } from '../hooks/useWholesaleLedger.ts';
import { useKoraStore } from '../store/koraStore.tsx';
import type {
  BookingKind,
  BrewMethod,
  OccupancyLevel,
  SubscriptionFrequency,
  WholesaleInquiryStatus,
  WholesaleOrderStatus,
} from '../types/kora.ts';
import type { KoraCmsState } from '../lib/cmsStore.ts';
import { OwnerCmsPanel } from './OwnerCmsPanel.tsx';
import { QrCanvas } from './QrCanvas.tsx';

const TABS: readonly { id: DrawerTabId; label: string }[] = [
  { id: 'walkthrough', label: 'Walk-Through' },
  { id: 'bookings', label: 'Book & Plans' },
  { id: 'studio', label: 'Brew Studio' },
  { id: 'member-pass', label: 'QR Pass' },
  { id: 'wholesale', label: 'Wholesale GST' },
  { id: 'live-floor', label: 'Live Floor' },
  { id: 'owner-cms', label: 'Owner CMS' },
];

function WalkthroughPanel() {
  const wt = useWalkthrough();
  return (
    <>
      <div className="k-panel">
        <h3>
          {wt.activeIndex + 1} / {wt.stops.length} · {wt.activeStop.label}
        </h3>
        <p>{wt.activeStop.summary}</p>
        <div className="k-field">
          <span>Scroll Progress ({wt.progress.toFixed(2)}) · Direction: {wt.direction}</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={wt.progress}
            onChange={(e) => wt.setProgress(Number(e.target.value), 'scroll')}
          />
        </div>
        <div className="k-row">
          <button type="button" className="k-action ghost" disabled={!wt.canGoPrev} onClick={() => wt.prevStop()}>
            Previous
          </button>
          <button type="button" className="k-action" disabled={!wt.canGoNext} onClick={() => wt.nextStop()}>
            Next Stop
          </button>
        </div>
      </div>
      <div className="k-grid-2">
        {wt.stops.map((stop) => (
          <button
            key={stop.id}
            type="button"
            className={`k-tab ${stop.id === wt.activeStopId ? 'on' : ''}`}
            style={{ textAlign: 'left', padding: 12 }}
            onClick={() => wt.goToStop(stop.id)}
          >
            <strong>{stop.label}</strong>
            <div style={{ marginTop: 4, fontSize: 12, opacity: 0.78 }}>{stop.summary}</div>
          </button>
        ))}
      </div>
    </>
  );
}

function BookingsPanel() {
  const b = useBookings();
  const [kind, setKind] = useState<BookingKind>('tasting-bar');
  const [date, setDate] = useState('2026-12-30');
  const [slotId, setSlotId] = useState('tb-0930');
  const [partySize, setPartySize] = useState(2);
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [priceReason, setPriceReason] = useState('Seasonal green bean revision');

  const slots = b.slots.filter((s) => s.kind === kind);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    b.createBooking({ kind, date, slotId, partySize, guestName, guestContact });
    setGuestName('');
    setGuestContact('');
  };

  return (
    <>
      <form className="k-panel" onSubmit={onSubmit}>
        <h3>Reserve Counter Seat or Cupping Flight</h3>
        <div className="k-grid-2">
          <label className="k-field">
            Experience
            <select
              value={kind}
              onChange={(e) => {
                const next = e.target.value as BookingKind;
                setKind(next);
                const first = b.slots.find((s) => s.kind === next);
                if (first) setSlotId(first.id);
              }}
            >
              <option value="tasting-bar">Tasting Bar Seat</option>
              <option value="cupping-flight">Cupping Flight</option>
            </select>
          </label>
          <label className="k-field">
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="k-field">
            Slot
            <select value={slotId} onChange={(e) => setSlotId(e.target.value)}>
              {slots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({b.getRemainingSeats(s.id, date)} left)
                </option>
              ))}
            </select>
          </label>
          <label className="k-field">
            Party Size
            <input
              type="number"
              min={1}
              max={8}
              value={partySize}
              onChange={(e) => setPartySize(Number(e.target.value))}
              required
            />
          </label>
          <label className="k-field">
            Guest Name
            <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your name" required />
          </label>
          <label className="k-field">
            Contact (Email / Phone)
            <input
              value={guestContact}
              onChange={(e) => setGuestContact(e.target.value)}
              placeholder="name@domain.com"
              required
            />
          </label>
        </div>
        <button type="submit" className="k-action">Confirm Reservation</button>
      </form>

      <div className="k-panel">
        <h3>Confirmed Reservations ({b.bookings.length})</h3>
        <div className="k-table-wrap">
          <table className="k-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>When</th>
                <th>Guest</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {b.bookings.map((rec) => (
                <tr key={rec.id}>
                  <td className="k-mono">{rec.confirmationId}</td>
                  <td>{rec.date} · {rec.slotLabel}</td>
                  <td>{rec.guestName} ({rec.partySize})</td>
                  <td>{rec.status}</td>
                  <td>
                    {rec.status === 'confirmed' ? (
                      <button
                        type="button"
                        className="k-tab"
                        onClick={() => b.cancelBooking(rec.id, 'Cancelled via Roastery Desk')}
                      >
                        Cancel
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="k-panel">
        <div className="k-row" style={{ justifyContent: 'space-between' }}>
          <h3>Bean Subscriptions (Est. ₹{b.activeMonthlyTotalInr.toFixed(0)}/mo)</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <input
              type="checkbox"
              checked={b.ownerMode}
              onChange={(e) => b.setOwnerMode(e.target.checked)}
            />
            Owner Pricing Mode
          </label>
        </div>
        {b.ownerMode ? (
          <label className="k-field">
            Override Audit Reason
            <input value={priceReason} onChange={(e) => setPriceReason(e.target.value)} />
          </label>
        ) : null}
        {b.plans.map((plan) => (
          <div key={plan.id} className="k-panel" style={{ gap: 8 }}>
            <div className="k-row" style={{ justifyContent: 'space-between' }}>
              <strong>{plan.name}</strong>
              <span>₹{plan.priceInr.toFixed(0)} · {plan.status}</span>
            </div>
            <div className="k-row">
              <select
                value={plan.frequency}
                onChange={(e) => b.setSubscriptionFrequency(plan.id, e.target.value as SubscriptionFrequency)}
                style={{ padding: '6px 8px', border: '1px solid rgba(42,18,16,.24)', background: '#fffdf9' }}
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
              </select>
              <button type="button" className="k-tab" onClick={() => b.toggleSubscriptionPause(plan.id)}>
                {plan.status === 'active' ? 'Pause' : 'Resume'}
              </button>
              {b.ownerMode ? (
                <>
                  <input
                    type="number"
                    min={1}
                    style={{ width: 90, padding: '6px 8px', border: '1px solid rgba(42,18,16,.24)', background: '#fffdf9' }}
                    value={priceDrafts[plan.id] ?? String(plan.priceInr)}
                    onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [plan.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    className="k-action"
                    onClick={() =>
                      b.updatePlanPrice(plan.id, Number(priceDrafts[plan.id] ?? plan.priceInr), priceReason)
                    }
                  >
                    Save ₹
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function StudioPanel() {
  const studio = useBaristaStudio();
  const timer = useBrewTimer(studio.activeMethod, studio.methodDefaults.targetTimeSeconds);

  return (
    <>
      <div className="k-panel">
        <h3>Active Single-Origin Lot</h3>
        <div className="k-grid-2">
          <label className="k-field">
            Batch
            <select value={studio.activeBatch.id} onChange={(e) => studio.selectBatch(e.target.value)}>
              {studio.batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchCode} · {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="k-field">
            Brew Method
            <select value={studio.activeMethod} onChange={(e) => studio.selectMethod(e.target.value as BrewMethod)}>
              <option value="v60">Hario V60</option>
              <option value="aeropress">AeroPress</option>
              <option value="espresso">Espresso</option>
            </select>
          </label>
        </div>
        <p>
          <strong>{studio.activeBatch.estate}</strong> · {studio.activeBatch.region} · {studio.activeBatch.process} ·{' '}
          {studio.activeBatch.elevationMasl} masl
        </p>
        <p>Notes: {studio.activeBatch.tastingNotes.join(', ')}</p>
        <p>
          Defaults: {studio.ratioResult.grindSetting} · {studio.ratioResult.waterTempC}°C · Target{' '}
          {timer.targetFormatted}
        </p>
      </div>

      <div className="k-panel">
        <h3>Ratio Calculator (1:{studio.ratioResult.ratio})</h3>
        <div className="k-grid-2">
          <label className="k-field">
            Dose (g)
            <input
              type="number"
              step="0.5"
              value={studio.customDoseGrams ?? studio.ratioResult.doseGrams}
              onChange={(e) => studio.setDose(Number(e.target.value))}
            />
          </label>
          <label className="k-field">
            Water / Yield (g)
            <input
              type="number"
              step="1"
              value={studio.customOutputGrams ?? studio.ratioResult.outputGrams}
              onChange={(e) => studio.setOutput(Number(e.target.value))}
            />
          </label>
          <label className="k-field">
            Custom Ratio (1:x)
            <input
              type="number"
              step="0.1"
              value={studio.customRatio ?? studio.ratioResult.ratio}
              onChange={(e) => studio.setRatio(Number(e.target.value))}
            />
          </label>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="button" className="k-action ghost" onClick={studio.resetOverrides}>
              Reset Defaults
            </button>
          </div>
        </div>
        <p>
          Result: <strong>{studio.ratioResult.doseGrams}g</strong> coffee →{' '}
          <strong>{studio.ratioResult.outputGrams}g</strong> output
          {studio.ratioResult.bloomGrams > 0 ? ` · Bloom ${studio.ratioResult.bloomGrams}g` : ''}
        </p>
      </div>

      <div className="k-panel">
        <h3>Pour / Brew Timer ({timer.phase})</h3>
        <div style={{ fontFamily: 'var(--serif)', fontSize: 44, letterSpacing: '0.08em' }}>
          {timer.elapsedFormatted} <span style={{ fontSize: 18, opacity: 0.6 }}>/ {timer.targetFormatted}</span>
        </div>
        <div className="k-row">
          <button type="button" className="k-action" onClick={timer.start} disabled={timer.phase === 'running'}>
            Start
          </button>
          <button type="button" className="k-action ghost" onClick={timer.pause} disabled={timer.phase !== 'running'}>
            Pause
          </button>
          <button type="button" className="k-action ghost" onClick={timer.reset}>
            Reset
          </button>
        </div>
        <ul>
          {studio.methodDefaults.steps.map((s) => (
            <li key={s.label}>
              {s.atSecond}s — {s.label}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function MemberPassPanel() {
  const pass = useMemberPass();
  return (
    <>
      <div className="k-panel">
        <div className="k-row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h3>{pass.member.displayName}</h3>
            <p className="k-mono">{pass.member.memberCode}</p>
            <p>
              Stamps: <strong>{pass.member.stampBalance}</strong> · Visits: {pass.member.lifetimeVisits}
            </p>
            <p className="k-mono">Nonce: {pass.qrPayload.nonce}</p>
          </div>
          <QrCanvas value={pass.qrSerialized} size={136} />
        </div>
        <div className="k-row">
          <button type="button" className="k-action ghost" onClick={pass.rotateToken}>
            Rotate QR
          </button>
          <button type="button" className="k-action" onClick={() => pass.verifyCheckIn(pass.qrSerialized, 1)}>
            Verify Check-In (+1)
          </button>
          <button
            type="button"
            className="k-action ghost"
            onClick={() => void pass.queueOfflineCheckIn(pass.qrSerialized, 1)}
          >
            Queue Offline ({pass.offlineQueue.filter((q) => !q.synced).length})
          </button>
          <button type="button" className="k-action ghost" onClick={() => void pass.syncOfflineQueue()}>
            Sync Queue
          </button>
        </div>
      </div>

      <div className="k-panel">
        <h3>Rewards</h3>
        {pass.rewards.map((r) => (
          <div key={r.id} className="k-row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>{r.name}</strong> ({r.stampsCost} stamps)
            </div>
            <button
              type="button"
              className="k-action"
              disabled={pass.member.stampBalance < r.stampsCost}
              onClick={() => pass.requestRedemption(r.id)}
            >
              Redeem
            </button>
          </div>
        ))}
        {pass.redemptions.length > 0 ? (
          <>
            <h3>Active Redemptions</h3>
            {pass.redemptions.map((rdm) => (
              <div key={rdm.id} className="k-row" style={{ justifyContent: 'space-between' }}>
                <span>
                  {rdm.rewardName} · <strong>{rdm.status}</strong>
                </span>
                {rdm.status === 'pending' ? (
                  <div className="k-row">
                    <button
                      type="button"
                      className="k-tab"
                      onClick={() => pass.updateRedemptionStatus(rdm.id, 'claimed')}
                    >
                      Claim
                    </button>
                    <button
                      type="button"
                      className="k-tab"
                      onClick={() => pass.updateRedemptionStatus(rdm.id, 'cancelled', 'Member cancelled')}
                    >
                      Refund
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </>
        ) : null}
      </div>

      <div className="k-panel">
        <h3>Recent Visits ({pass.visits.length})</h3>
        <ul>
          {pass.visits.slice(0, 6).map((v) => (
            <li key={v.id}>
              {v.stampsDelta >= 0 ? `+${v.stampsDelta}` : v.stampsDelta} · {v.source} · {v.reason}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function WholesalePanel() {
  const ws = useWholesaleLedger();
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('24');
  const [estimatedKg, setEstimatedKg] = useState(25);
  const [preferredProducts, setPreferredProducts] = useState('House Espresso 1kg, Sourdough');

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ws.submitInquiry({
      businessName,
      contactName,
      contactEmail,
      gstin,
      stateCode,
      estimatedKgPerMonth: estimatedKg,
      preferredProducts,
    });
    setBusinessName('');
    setContactName('');
    setContactEmail('');
    setGstin('');
  };

  return (
    <>
      <form className="k-panel" onSubmit={onSubmit}>
        <h3>B2B Wholesale Inquiry</h3>
        <div className="k-grid-2">
          <label className="k-field">
            Business Name
            <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
          </label>
          <label className="k-field">
            Contact Person
            <input value={contactName} onChange={(e) => setContactName(e.target.value)} required />
          </label>
          <label className="k-field">
            Email
            <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} required />
          </label>
          <label className="k-field">
            GSTIN
            <input value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="24ABCDE0000F1Z5" required />
          </label>
          <label className="k-field">
            State Code
            <input value={stateCode} onChange={(e) => setStateCode(e.target.value)} required />
          </label>
          <label className="k-field">
            Est. kg / month
            <input
              type="number"
              min={1}
              value={estimatedKg}
              onChange={(e) => setEstimatedKg(Number(e.target.value))}
              required
            />
          </label>
        </div>
        <label className="k-field">
          Products
          <input value={preferredProducts} onChange={(e) => setPreferredProducts(e.target.value)} required />
        </label>
        <div className="k-row">
          <button type="submit" className="k-action">Submit Inquiry</button>
          <button type="button" className="k-action ghost" onClick={ws.downloadLedgerCsv}>
            Export GST CSV
          </button>
          <button type="button" className="k-action ghost" onClick={ws.downloadInquiriesCsv}>
            Export Inquiries CSV
          </button>
        </div>
      </form>

      <div className="k-panel">
        <h3>Order Queue &amp; GST Split</h3>
        <div className="k-table-wrap">
          <table className="k-table">
            <thead>
              <tr>
                <th>Order / Invoice</th>
                <th>Supply</th>
                <th>Taxable</th>
                <th>GST</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {ws.orders.map((ord) => {
                const s = ws.getOrderGstSummary(ord.items, ord.placeOfSupplyStateCode);
                return (
                  <tr key={ord.id}>
                    <td>
                      <div className="k-mono">{ord.orderNumber}</div>
                      <small>{ord.invoiceNumber ?? 'Uninvoiced'}</small>
                    </td>
                    <td>{s.supplyType}</td>
                    <td>₹{s.taxableTotalInr.toFixed(0)}</td>
                    <td>₹{s.taxTotalInr.toFixed(0)}</td>
                    <td>₹{s.grandTotalInr.toFixed(0)}</td>
                    <td>
                      <select
                        value={ord.status}
                        onChange={(e) => ws.updateOrderStatus(ord.id, e.target.value as WholesaleOrderStatus)}
                      >
                        <option value="queued">queued</option>
                        <option value="roasting">roasting</option>
                        <option value="packed">packed</option>
                        <option value="dispatched">dispatched</option>
                        <option value="invoiced">invoiced</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="k-panel">
        <h3>Inquiries ({ws.inquiries.length})</h3>
        {ws.inquiries.map((inq) => (
          <div key={inq.id} className="k-row" style={{ justifyContent: 'space-between' }}>
            <span>
              <strong className="k-mono">{inq.inquiryCode}</strong> · {inq.businessName} ({inq.estimatedKgPerMonth} kg/mo)
            </span>
            <select
              value={inq.status}
              onChange={(e) => ws.updateInquiryStatus(inq.id, e.target.value as WholesaleInquiryStatus)}
            >
              <option value="new">new</option>
              <option value="reviewing">reviewing</option>
              <option value="quoted">quoted</option>
              <option value="approved">approved</option>
              <option value="declined">declined</option>
            </select>
          </div>
        ))}
      </div>
    </>
  );
}

function LiveFloorPanel() {
  const floor = useLiveFloor();
  const { state } = useKoraStore();
  const [reason, setReason] = useState('Manual shift check');

  return (
    <>
      <div className="k-panel">
        <h3>Current Floor Occupancy</h3>
        <p style={{ fontSize: 16 }}>
          <strong style={{ textTransform: 'capitalize' }}>{floor.occupancy}</strong> · {floor.seatedGuests}/
          {floor.maxCapacity} seats occupied
        </p>
        <label className="k-field">
          Mandatory Update Reason
          <input value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <div className="k-row">
          {(['quiet', 'buzzing', 'full'] as OccupancyLevel[]).map((level) => (
            <button
              key={level}
              type="button"
              className={`k-tab ${floor.occupancy === level ? 'on' : ''}`}
              onClick={() => floor.setOccupancy(level, reason)}
            >
              {level}
            </button>
          ))}
        </div>
        <label className="k-field">
          Live Front-Desk Staff Note
          <input value={floor.staffNote} onChange={(e) => floor.setStaffNote(e.target.value)} />
        </label>
      </div>

      <div className="k-grid-2">
        <div className="k-panel">
          <h3>{floor.roastCountdown.label}</h3>
          <div className="k-mono" style={{ fontSize: 24 }}>{floor.roastCountdown.formatted}</div>
          <p>{floor.roastCountdown.batchRef}</p>
          <button type="button" className="k-action ghost" onClick={() => floor.rollNextRoastBatch()}>
            Roll Next Roast
          </button>
        </div>
        <div className="k-panel">
          <h3>{floor.bakehouseCountdown.label}</h3>
          <div className="k-mono" style={{ fontSize: 24 }}>{floor.bakehouseCountdown.formatted}</div>
          <p>{floor.bakehouseCountdown.batchRef}</p>
          <button type="button" className="k-action ghost" onClick={() => floor.rollNextBakehouseDrop()}>
            Roll Next Bake
          </button>
        </div>
      </div>

      <div className="k-panel">
        <h3>Recent Audit Log ({state.auditLog.length})</h3>
        <ul>
          {state.auditLog.slice(0, 8).map((entry) => (
            <li key={entry.id}>
              <strong>{entry.domain}</strong> · {entry.action}: {entry.summary}
              {entry.reason ? ` (${entry.reason})` : ''}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function RoasteryDrawer({
  open,
  activeTab,
  cms,
  onUpdateCms,
  onResetCms,
  onSelectTab,
  onClose,
}: {
  open: boolean;
  activeTab: DrawerTabId;
  cms: KoraCmsState;
  onUpdateCms: (next: KoraCmsState) => void;
  onResetCms: () => void;
  onSelectTab: (tab: DrawerTabId) => void;
  onClose: () => void;
}) {
  const { lastError, lastMessage } = useKoraStore();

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

  return (
    <div className="k-drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Kora Roastery Desk">
      <aside className="k-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="k-drawer-head">
          <div>
            <h2>Roastery Desk</h2>
            <p style={{ fontSize: 12, opacity: 0.7 }}>Sindhu Bhavan Road, Ahmedabad · Local Demo Mode</p>
          </div>
          <button type="button" className="k-drawer-close" onClick={onClose}>
            CLOSE
          </button>
        </div>

        <nav className="k-drawer-tabs" aria-label="Roastery Desk Modules">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`k-tab ${activeTab === tab.id ? 'on' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="k-drawer-body">
          {lastError ? <div className="k-status-bar err" role="alert">{lastError}</div> : null}
          {lastMessage ? <div className="k-status-bar">{lastMessage}</div> : null}

          {activeTab === 'walkthrough' ? <WalkthroughPanel /> : null}
          {activeTab === 'bookings' ? <BookingsPanel /> : null}
          {activeTab === 'studio' ? <StudioPanel /> : null}
          {activeTab === 'member-pass' ? <MemberPassPanel /> : null}
          {activeTab === 'wholesale' ? <WholesalePanel /> : null}
          {activeTab === 'live-floor' ? <LiveFloorPanel /> : null}
          {activeTab === 'owner-cms' ? (
            <OwnerCmsPanel cms={cms} onUpdateCms={onUpdateCms} onResetCms={onResetCms} />
          ) : null}
        </div>
      </aside>
    </div>
  );
}
