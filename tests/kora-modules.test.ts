import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSeedState } from '../src/data/seed.ts';
import { koraReducer } from '../src/store/koraReducer.ts';
import {
  calculateBrewRatio,
  createInitialTimer,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer,
} from '../src/utils/brew.ts';
import { computeCountdown } from '../src/utils/countdown.ts';
import { exportWholesaleInquiriesCsv, exportWholesaleLedgerCsv } from '../src/utils/csv.ts';
import { calculateWholesaleGst } from '../src/utils/gst.ts';
import { buildMemberQrPayload, serializeQrPayload, verifyQrPayload } from '../src/utils/qr.ts';

const FIXED_NOW = Date.parse('2026-12-28T12:00:00.000Z');

describe('1. Spatial Roastery Walk-Through State', () => {
  it('resolves all 4 stops across progress range 0..1 and tracks direction', () => {
    let state = createSeedState(FIXED_NOW);
    assert.equal(state.walkthrough.activeStopId, 'roasting-floor');
    assert.equal(state.walkthrough.activeIndex, 0);

    state = koraReducer(state, { type: 'WALKTHROUGH_SET_PROGRESS', progress: 0.35, source: 'scroll' }).state;
    assert.equal(state.walkthrough.activeStopId, 'tasting-counter');
    assert.equal(state.walkthrough.direction, 'forward');

    state = koraReducer(state, { type: 'WALKTHROUGH_STEP', delta: 1 }).state;
    assert.equal(state.walkthrough.activeStopId, 'bakery-vault');

    state = koraReducer(state, { type: 'WALKTHROUGH_JUMP_STOP', stopId: 'quiet-courtyard' }).state;
    assert.equal(state.walkthrough.activeStopId, 'quiet-courtyard');
    assert.equal(state.walkthrough.activeIndex, 3);

    state = koraReducer(state, { type: 'WALKTHROUGH_STEP', delta: -1 }).state;
    assert.equal(state.walkthrough.activeStopId, 'bakery-vault');
    assert.equal(state.walkthrough.direction, 'backward');
  });
});

describe('2. Booking & Subscription Engine', () => {
  it('creates bookings with confirmation ID and rejects over-capacity reservations', () => {
    const initial = createSeedState(FIXED_NOW);
    const created = koraReducer(initial, {
      type: 'BOOKING_CREATE',
      nowMs: FIXED_NOW,
      input: {
        kind: 'tasting-bar',
        date: '2026-12-29',
        slotId: 'tb-1130', // seed already has 2/6 reserved
        partySize: 4,
        guestName: 'Siddharth Rao',
        guestContact: 's***@demo.local',
      },
    });
    assert.equal(created.lastError, null);
    assert.match(created.state.bookings.bookings[0]!.confirmationId, /^KORA-TB-[A-Z0-9]{6}$/);

    const overflow = koraReducer(created.state, {
      type: 'BOOKING_CREATE',
      nowMs: FIXED_NOW + 1000,
      input: {
        kind: 'tasting-bar',
        date: '2026-12-29',
        slotId: 'tb-1130',
        partySize: 1,
        guestName: 'Overflow Guest',
        guestContact: 'o***@demo.local',
      },
    });
    assert.match(overflow.lastError ?? '', /Only 0 seat/);
  });

  it('guards owner pricing updates and supports pause/resume + frequency changes', () => {
    let state = createSeedState(FIXED_NOW);
    const blocked = koraReducer(state, {
      type: 'SUBSCRIPTION_UPDATE_PRICE',
      planId: 'sub-filter-250',
      priceInr: 740,
      reason: 'Freight revision',
      nowMs: FIXED_NOW,
    });
    assert.match(blocked.lastError ?? '', /Enable Owner Mode/);

    state = koraReducer(state, { type: 'SUBSCRIPTION_OWNER_MODE', enabled: true, nowMs: FIXED_NOW }).state;
    const updated = koraReducer(state, {
      type: 'SUBSCRIPTION_UPDATE_PRICE',
      planId: 'sub-filter-250',
      priceInr: 740,
      reason: 'Freight revision',
      nowMs: FIXED_NOW,
    });
    assert.equal(updated.lastError, null);
    assert.equal(updated.state.bookings.plans[0]!.priceInr, 740);

    const paused = koraReducer(updated.state, {
      type: 'SUBSCRIPTION_TOGGLE_PAUSE',
      planId: 'sub-filter-250',
      nowMs: FIXED_NOW,
    });
    assert.equal(paused.state.bookings.plans[0]!.status, 'paused');

    const freq = koraReducer(paused.state, {
      type: 'SUBSCRIPTION_SET_FREQUENCY',
      planId: 'sub-filter-250',
      frequency: 'weekly',
      nowMs: FIXED_NOW,
    });
    assert.equal(freq.state.bookings.plans[0]!.frequency, 'weekly');
  });
});

describe('3. Barista & Roast Studio State + Headless Brew Timer', () => {
  it('computes forward and reverse brew ratios for V60, AeroPress, and Espresso', () => {
    const seed = createSeedState(FIXED_NOW);
    const batch = seed.studio.batches[0]!;

    const v60 = calculateBrewRatio({ method: 'v60', doseGrams: 18, defaults: batch.methodDefaults.v60 });
    assert.equal(v60.outputGrams, 288);
    assert.equal(v60.bloomGrams, 54);

    const aeropress = calculateBrewRatio({
      method: 'aeropress',
      outputGrams: 260,
      defaults: batch.methodDefaults.aeropress,
    });
    assert.equal(aeropress.doseGrams, 20);

    const espresso = calculateBrewRatio({
      method: 'espresso',
      doseGrams: 18.5,
      ratio: 2.0,
      defaults: batch.methodDefaults.espresso,
    });
    assert.equal(espresso.outputGrams, 37);
    assert.equal(espresso.bloomGrams, 0);
  });

  it('drives headless timer through idle -> running -> paused -> completed -> reset', () => {
    let t = createInitialTimer('espresso', 30);
    assert.equal(t.phase, 'idle');

    t = startTimer(t, 1000);
    t = tickTimer(t, 12_200);
    assert.equal(t.elapsedSeconds, 11);
    assert.equal(t.remainingSeconds, 19);

    t = pauseTimer(t, 16_000);
    assert.equal(t.phase, 'paused');
    assert.equal(t.elapsedSeconds, 15);

    t = startTimer(t, 20_000);
    t = tickTimer(t, 40_000);
    assert.equal(t.phase, 'completed');
    assert.equal(t.remainingSeconds, 0);

    t = resetTimer(t);
    assert.equal(t.phase, 'idle');
    assert.equal(t.elapsedSeconds, 0);
    assert.equal(t.remainingSeconds, 30);
  });
});

describe('4. Member QR Bean Pass', () => {
  it('validates rotating QR payload, blocks expiry/tampering/replay, and handles redemption refunds', () => {
    let state = createSeedState(FIXED_NOW);
    const payload = buildMemberQrPayload({
      tenantSlug: state.tenant.tenantSlug,
      member: state.memberPass.member,
      nowMs: FIXED_NOW,
      ttlSeconds: 60,
      nonceCounter: 1,
    });
    const raw = serializeQrPayload(payload);

    // Valid check-in
    const okRes = koraReducer(state, { type: 'MEMBER_VERIFY_QR_CHECKIN', rawPayload: raw, nowMs: FIXED_NOW + 5000 });
    assert.equal(okRes.lastError, null);
    assert.equal(okRes.state.memberPass.member.stampBalance, 7);
    state = okRes.state;

    // Replay blocked
    const replay = koraReducer(state, { type: 'MEMBER_VERIFY_QR_CHECKIN', rawPayload: raw, nowMs: FIXED_NOW + 6000 });
    assert.match(replay.lastError ?? '', /replay-detected/);

    // Expiry blocked
    const expired = verifyQrPayload(raw, {
      expectedTenant: state.tenant.tenantSlug,
      consumedNonces: [],
      nowMs: FIXED_NOW + 61_000,
    });
    assert.equal(expired.valid, false);
    assert.equal(expired.reason, 'expired');

    // Tampered signature blocked
    const tampered = serializeQrPayload({ ...payload, memberCode: 'FAKE-9999' });
    assert.equal(
      verifyQrPayload(tampered, { expectedTenant: state.tenant.tenantSlug, consumedNonces: [], nowMs: FIXED_NOW }).reason,
      'invalid-signature'
    );

    // Redemption request + cancel refund
    const redeemed = koraReducer(state, { type: 'MEMBER_REQUEST_REDEMPTION', rewardId: 'rwd-pourover', nowMs: FIXED_NOW });
    assert.equal(redeemed.state.memberPass.member.stampBalance, 2);
    const rdmId = redeemed.state.memberPass.redemptions[0]!.id;
    const refunded = koraReducer(redeemed.state, {
      type: 'MEMBER_UPDATE_REDEMPTION',
      redemptionId: rdmId,
      status: 'cancelled',
      nowMs: FIXED_NOW + 1000,
    });
    assert.equal(refunded.state.memberPass.member.stampBalance, 7);
  });
});

describe('5. Wholesale & GST Ledger', () => {
  it('splits intra-state CGST/SGST and applies inter-state IGST accurately', () => {
    const seed = createSeedState(FIXED_NOW);
    const intraOrder = seed.wholesale.orders[0]!; // Gujarat 24 -> 24
    const intra = calculateWholesaleGst(intraOrder.items, '24', intraOrder.placeOfSupplyStateCode);
    assert.equal(intra.supplyType, 'intra-state');
    assert.equal(intra.igstTotalInr, 0);
    assert.equal(intra.cgstTotalInr, intra.sgstTotalInr);
    assert.ok(intra.cgstTotalInr > 0);

    const interOrder = seed.wholesale.orders[1]!; // Gujarat 24 -> Maharashtra 27
    const inter = calculateWholesaleGst(interOrder.items, '24', interOrder.placeOfSupplyStateCode);
    assert.equal(inter.supplyType, 'inter-state');
    assert.equal(inter.cgstTotalInr, 0);
    assert.equal(inter.sgstTotalInr, 0);
    assert.ok(inter.igstTotalInr > 0);
  });

  it('exports RFC4180 CSV and neutralizes formula injection prefixes', () => {
    let state = createSeedState(FIXED_NOW);
    const submitted = koraReducer(state, {
      type: 'WHOLESALE_SUBMIT_INQUIRY',
      nowMs: FIXED_NOW,
      input: {
        businessName: '=SUM(A1:A2) Cafe',
        contactName: 'Test Buyer',
        contactEmail: 't***@demo.local',
        gstin: '24AAAAA0000A1Z5',
        stateCode: '24',
        estimatedKgPerMonth: 15,
        preferredProducts: 'Espresso',
      },
    });
    assert.equal(submitted.lastError, null);
    state = submitted.state;

    const ledgerCsv = exportWholesaleLedgerCsv(state.wholesale.orders, state.tenant.stateCode);
    assert.match(ledgerCsv, /^"Order Number"/);
    assert.match(ledgerCsv, /KORA-WS-2612-01/);

    const inquiriesCsv = exportWholesaleInquiriesCsv(state.wholesale.inquiries);
    assert.match(inquiriesCsv, /"'=SUM\(A1:A2\) Cafe"/);
  });
});

describe('6. Live Floor & Batch Status', () => {
  it('requires reason for occupancy override and computes countdown snapshots', () => {
    let state = createSeedState(FIXED_NOW);
    const missingReason = koraReducer(state, {
      type: 'LIVE_FLOOR_SET_OCCUPANCY',
      occupancy: 'full',
      reason: '   ',
      nowMs: FIXED_NOW,
    });
    assert.match(missingReason.lastError ?? '', /reason is required/);

    const updated = koraReducer(state, {
      type: 'LIVE_FLOOR_SET_OCCUPANCY',
      occupancy: 'full',
      reason: 'Saturday evening rush',
      nowMs: FIXED_NOW,
    });
    assert.equal(updated.state.liveFloor.occupancy, 'full');
    assert.equal(updated.state.liveFloor.seatedGuests, 38);

    const roastSnap = computeCountdown(updated.state.liveFloor.nextRoastBatch, FIXED_NOW);
    assert.equal(roastSnap.isDue, false);
    assert.equal(roastSnap.minutes, 42);
    assert.equal(roastSnap.formatted, '00:42:00');
  });
});
