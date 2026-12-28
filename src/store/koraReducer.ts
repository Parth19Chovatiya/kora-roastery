import { createSeedState } from '../data/seed.ts';
import type {
  AuditEntry,
  BookingInput,
  BookingRecord,
  BrewMethod,
  KoraStoreState,
  OccupancyLevel,
  RedemptionStatus,
  SubscriptionFrequency,
  TransitionSource,
  WalkthroughStopId,
  WholesaleInquiry,
  WholesaleInquiryInput,
  WholesaleInquiryStatus,
  WholesaleLineItem,
  WholesaleOrder,
  WholesaleOrderStatus,
} from '../types/kora.ts';
import { generateConfirmationId, validateBookingInput } from '../utils/booking.ts';
import { rollDropForward } from '../utils/countdown.ts';
import { verifyQrPayload } from '../utils/qr.ts';
import {
  stepWalkthrough,
  transitionWalkthroughByProgress,
  transitionWalkthroughToStop,
} from '../utils/walkthrough.ts';

export type KoraAction =
  | { type: 'RESET_DEMO'; nowMs?: number }
  | { type: 'HYDRATE'; state: KoraStoreState }
  /* 1. Walk-Through */
  | { type: 'WALKTHROUGH_SET_PROGRESS'; progress: number; source?: TransitionSource; nowIso?: string }
  | { type: 'WALKTHROUGH_JUMP_STOP'; stopId: WalkthroughStopId; source?: TransitionSource; nowIso?: string }
  | { type: 'WALKTHROUGH_STEP'; delta: -1 | 1; source?: TransitionSource; nowIso?: string }
  /* 2. Bookings & Subscriptions */
  | { type: 'BOOKING_CREATE'; input: BookingInput; nowMs?: number }
  | { type: 'BOOKING_CANCEL'; bookingId: string; reason: string; nowMs?: number }
  | { type: 'SUBSCRIPTION_SET_FREQUENCY'; planId: string; frequency: SubscriptionFrequency; nowMs?: number }
  | { type: 'SUBSCRIPTION_TOGGLE_PAUSE'; planId: string; nowMs?: number }
  | { type: 'SUBSCRIPTION_SET_GRIND'; planId: string; grindProfile: 'whole-bean' | 'pour-over' | 'espresso' | 'aeropress'; nowMs?: number }
  | { type: 'SUBSCRIPTION_OWNER_MODE'; enabled: boolean; nowMs?: number }
  | { type: 'SUBSCRIPTION_UPDATE_PRICE'; planId: string; priceInr: number; reason: string; nowMs?: number }
  /* 3. Barista & Roast Studio */
  | { type: 'STUDIO_SELECT_BATCH'; batchId: string }
  | { type: 'STUDIO_SELECT_METHOD'; method: BrewMethod }
  | { type: 'STUDIO_SET_OVERRIDES'; doseGrams?: number | null; outputGrams?: number | null; ratio?: number | null }
  /* 4. Member QR Bean Pass */
  | { type: 'MEMBER_VERIFY_QR_CHECKIN'; rawPayload: string; stampsToAdd?: number; note?: string; source?: 'qr-scan' | 'offline-sync'; nowMs?: number }
  | { type: 'MEMBER_MANUAL_STAMP'; stampsDelta: number; reason: string; nowMs?: number }
  | { type: 'MEMBER_REQUEST_REDEMPTION'; rewardId: string; nowMs?: number }
  | { type: 'MEMBER_UPDATE_REDEMPTION'; redemptionId: string; status: RedemptionStatus; reason?: string; nowMs?: number }
  /* 5. Wholesale & GST Ledger */
  | { type: 'WHOLESALE_SUBMIT_INQUIRY'; input: WholesaleInquiryInput; nowMs?: number }
  | { type: 'WHOLESALE_UPDATE_INQUIRY_STATUS'; inquiryId: string; status: WholesaleInquiryStatus; nowMs?: number }
  | { type: 'WHOLESALE_CREATE_ORDER'; buyerName: string; buyerGstin: string; placeOfSupplyStateCode: string; dueDate: string; items: WholesaleLineItem[]; nowMs?: number }
  | { type: 'WHOLESALE_UPDATE_ORDER_STATUS'; orderId: string; status: WholesaleOrderStatus; nowMs?: number }
  /* 6. Live Floor & Batch Status */
  | { type: 'LIVE_FLOOR_SET_OCCUPANCY'; occupancy: OccupancyLevel; seatedGuests?: number; reason: string; nowMs?: number }
  | { type: 'LIVE_FLOOR_SET_NOTE'; note: string; nowMs?: number }
  | { type: 'LIVE_FLOOR_ROLL_DROP'; kind: 'roast-batch' | 'bakehouse-drop'; batchRef?: string; nowMs?: number };

export type KoraReducerResult = {
  state: KoraStoreState;
  lastError: string | null;
  lastMessage: string | null;
};

function makeId(prefix: string, nowMs: number, seed: number): string {
  return `${prefix}-${nowMs.toString(36)}-${Math.abs(seed).toString(36)}`;
}

function appendAudit(
  state: KoraStoreState,
  entry: Omit<AuditEntry, 'id' | 'timestamp'>,
  nowMs: number
): AuditEntry[] {
  const created: AuditEntry = {
    id: makeId('aud', nowMs, state.auditLog.length + 1),
    timestamp: new Date(nowMs).toISOString(),
    ...entry,
  };
  return [created, ...state.auditLog].slice(0, 120);
}

export function koraReducer(
  state: KoraStoreState,
  action: KoraAction
): KoraReducerResult {
  switch (action.type) {
    case 'RESET_DEMO': {
      return {
        state: createSeedState(action.nowMs ?? Date.now()),
        lastError: null,
        lastMessage: 'Demo state reset to seeded defaults.',
      };
    }

    case 'HYDRATE': {
      return {
        state: action.state,
        lastError: null,
        lastMessage: null,
      };
    }

    /* ---------------------- 1. Spatial Walk-Through ---------------------- */
    case 'WALKTHROUGH_SET_PROGRESS': {
      const next = transitionWalkthroughByProgress(
        state.walkthrough,
        action.progress,
        action.source ?? 'scroll',
        action.nowIso
      );
      return {
        state: { ...state, walkthrough: next },
        lastError: null,
        lastMessage: null,
      };
    }

    case 'WALKTHROUGH_JUMP_STOP': {
      const next = transitionWalkthroughToStop(
        state.walkthrough,
        action.stopId,
        action.source ?? 'jump',
        action.nowIso
      );
      return {
        state: { ...state, walkthrough: next },
        lastError: null,
        lastMessage: `Moved to ${next.activeStopId}.`,
      };
    }

    case 'WALKTHROUGH_STEP': {
      const next = stepWalkthrough(
        state.walkthrough,
        action.delta,
        action.source ?? 'step',
        action.nowIso
      );
      return {
        state: { ...state, walkthrough: next },
        lastError: null,
        lastMessage: `Stepped to ${next.activeStopId}.`,
      };
    }

    /* ---------------- 2. Booking & Subscription Engine ------------------- */
    case 'BOOKING_CREATE': {
      const nowMs = action.nowMs ?? Date.now();
      const validation = validateBookingInput(
        action.input,
        state.bookings.slots,
        state.bookings.bookings
      );
      if (!validation.ok) {
        return { state, lastError: validation.error, lastMessage: null };
      }

      const seed = `${action.input.kind}|${action.input.date}|${action.input.slotId}|${action.input.guestName}|${nowMs}`;
      const confirmationId = generateConfirmationId(action.input.kind, seed);
      const record: BookingRecord = {
        id: makeId('bkg', nowMs, state.bookings.bookings.length + 1),
        confirmationId,
        kind: action.input.kind,
        date: action.input.date,
        slotId: validation.slot.id,
        slotLabel: validation.slot.label,
        partySize: action.input.partySize,
        guestName: action.input.guestName.trim(),
        guestContact: action.input.guestContact.trim(),
        notes: (action.input.notes ?? '').trim(),
        status: 'confirmed',
        createdAt: new Date(nowMs).toISOString(),
      };

      return {
        state: {
          ...state,
          bookings: {
            ...state.bookings,
            bookings: [record, ...state.bookings.bookings],
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'booking',
              action: 'booking_created',
              actor: 'guest',
              summary: `Confirmed ${record.confirmationId} (${record.kind}, ${record.partySize} guest(s), ${record.date} ${record.slotLabel}).`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Booking confirmed: ${confirmationId}`,
      };
    }

    case 'BOOKING_CANCEL': {
      const nowMs = action.nowMs ?? Date.now();
      const trimmedReason = action.reason.trim();
      if (!trimmedReason) {
        return { state, lastError: 'Cancellation reason is required.', lastMessage: null };
      }
      const target = state.bookings.bookings.find((b) => b.id === action.bookingId);
      if (!target) {
        return { state, lastError: 'Booking not found.', lastMessage: null };
      }
      if (target.status === 'cancelled') {
        return { state, lastError: 'Booking is already cancelled.', lastMessage: null };
      }

      return {
        state: {
          ...state,
          bookings: {
            ...state.bookings,
            bookings: state.bookings.bookings.map((b) =>
              b.id === action.bookingId ? { ...b, status: 'cancelled' } : b
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'booking',
              action: 'booking_cancelled',
              actor: 'owner',
              summary: `Cancelled ${target.confirmationId}.`,
              reason: trimmedReason,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Cancelled ${target.confirmationId}.`,
      };
    }

    case 'SUBSCRIPTION_SET_FREQUENCY': {
      const nowMs = action.nowMs ?? Date.now();
      const target = state.bookings.plans.find((p) => p.id === action.planId);
      if (!target) return { state, lastError: 'Subscription plan not found.', lastMessage: null };

      return {
        state: {
          ...state,
          bookings: {
            ...state.bookings,
            plans: state.bookings.plans.map((p) =>
              p.id === action.planId
                ? { ...p, frequency: action.frequency, updatedAt: new Date(nowMs).toISOString() }
                : p
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'subscription',
              action: 'subscription_frequency_changed',
              actor: 'member',
              summary: `Updated ${target.name} frequency to ${action.frequency}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `${target.name} set to ${action.frequency}.`,
      };
    }

    case 'SUBSCRIPTION_TOGGLE_PAUSE': {
      const nowMs = action.nowMs ?? Date.now();
      const target = state.bookings.plans.find((p) => p.id === action.planId);
      if (!target) return { state, lastError: 'Subscription plan not found.', lastMessage: null };
      const nextStatus = target.status === 'active' ? 'paused' : 'active';

      return {
        state: {
          ...state,
          bookings: {
            ...state.bookings,
            plans: state.bookings.plans.map((p) =>
              p.id === action.planId
                ? { ...p, status: nextStatus, updatedAt: new Date(nowMs).toISOString() }
                : p
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'subscription',
              action: nextStatus === 'paused' ? 'subscription_paused' : 'subscription_resumed',
              actor: 'member',
              summary: `${nextStatus === 'paused' ? 'Paused' : 'Resumed'} ${target.name}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `${target.name} is now ${nextStatus}.`,
      };
    }

    case 'SUBSCRIPTION_SET_GRIND': {
      const nowMs = action.nowMs ?? Date.now();
      const target = state.bookings.plans.find((p) => p.id === action.planId);
      if (!target) return { state, lastError: 'Subscription plan not found.', lastMessage: null };

      return {
        state: {
          ...state,
          bookings: {
            ...state.bookings,
            plans: state.bookings.plans.map((p) =>
              p.id === action.planId
                ? { ...p, grindProfile: action.grindProfile, updatedAt: new Date(nowMs).toISOString() }
                : p
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'subscription',
              action: 'subscription_grind_changed',
              actor: 'member',
              summary: `Set ${target.name} grind profile to ${action.grindProfile}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `${target.name} grind updated to ${action.grindProfile}.`,
      };
    }

    case 'SUBSCRIPTION_OWNER_MODE': {
      const nowMs = action.nowMs ?? Date.now();
      return {
        state: {
          ...state,
          bookings: { ...state.bookings, ownerMode: action.enabled },
          auditLog: appendAudit(
            state,
            {
              domain: 'subscription',
              action: action.enabled ? 'owner_mode_enabled' : 'owner_mode_disabled',
              actor: 'owner',
              summary: `Owner pricing mode ${action.enabled ? 'enabled' : 'disabled'}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Owner pricing mode ${action.enabled ? 'enabled' : 'disabled'}.`,
      };
    }

    case 'SUBSCRIPTION_UPDATE_PRICE': {
      const nowMs = action.nowMs ?? Date.now();
      if (!state.bookings.ownerMode) {
        return {
          state,
          lastError: 'Enable Owner Mode before editing subscription pricing.',
          lastMessage: null,
        };
      }
      if (!Number.isFinite(action.priceInr) || action.priceInr <= 0) {
        return { state, lastError: 'Plan price must be greater than 0.', lastMessage: null };
      }
      const reason = action.reason.trim();
      if (!reason) {
        return { state, lastError: 'Price override reason is required.', lastMessage: null };
      }
      const target = state.bookings.plans.find((p) => p.id === action.planId);
      if (!target) return { state, lastError: 'Subscription plan not found.', lastMessage: null };
      const roundedPrice = Math.round(action.priceInr * 100) / 100;

      return {
        state: {
          ...state,
          bookings: {
            ...state.bookings,
            plans: state.bookings.plans.map((p) =>
              p.id === action.planId
                ? { ...p, priceInr: roundedPrice, updatedAt: new Date(nowMs).toISOString() }
                : p
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'subscription',
              action: 'subscription_price_override',
              actor: 'owner',
              summary: `Changed ${target.name} price from INR ${target.priceInr} to INR ${roundedPrice}.`,
              reason,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Updated ${target.name} to INR ${roundedPrice}.`,
      };
    }

    /* ------------------ 3. Barista & Roast Studio ------------------------ */
    case 'STUDIO_SELECT_BATCH': {
      const exists = state.studio.batches.some((b) => b.id === action.batchId);
      if (!exists) return { state, lastError: 'Origin batch not found.', lastMessage: null };
      return {
        state: {
          ...state,
          studio: {
            ...state.studio,
            activeBatchId: action.batchId,
            customDoseGrams: null,
            customOutputGrams: null,
            customRatio: null,
          },
        },
        lastError: null,
        lastMessage: 'Active origin batch switched.',
      };
    }

    case 'STUDIO_SELECT_METHOD': {
      return {
        state: {
          ...state,
          studio: {
            ...state.studio,
            activeMethod: action.method,
            customDoseGrams: null,
            customOutputGrams: null,
            customRatio: null,
          },
        },
        lastError: null,
        lastMessage: null,
      };
    }

    case 'STUDIO_SET_OVERRIDES': {
      return {
        state: {
          ...state,
          studio: {
            ...state.studio,
            customDoseGrams:
              action.doseGrams !== undefined ? action.doseGrams : state.studio.customDoseGrams,
            customOutputGrams:
              action.outputGrams !== undefined
                ? action.outputGrams
                : state.studio.customOutputGrams,
            customRatio:
              action.ratio !== undefined ? action.ratio : state.studio.customRatio,
          },
        },
        lastError: null,
        lastMessage: null,
      };
    }

    /* --------------------- 4. Member QR Bean Pass ------------------------ */
    case 'MEMBER_VERIFY_QR_CHECKIN': {
      const nowMs = action.nowMs ?? Date.now();
      const check = verifyQrPayload(action.rawPayload, {
        expectedTenant: state.tenant.tenantSlug,
        consumedNonces: state.memberPass.consumedNonces,
        nowMs,
      });

      if (!check.valid || !check.payload) {
        return {
          state: {
            ...state,
            auditLog: appendAudit(
              state,
              {
                domain: 'member-pass',
                action: 'qr_checkin_rejected',
                actor: 'barista',
                summary: `Rejected QR check-in (${check.reason}).`,
              },
              nowMs
            ),
          },
          lastError: `QR verification failed: ${check.reason}`,
          lastMessage: null,
        };
      }

      const stamps = Math.max(1, Math.round(action.stampsToAdd ?? 1));
      const visit = {
        id: makeId('vis', nowMs, state.memberPass.visits.length + 1),
        memberId: check.payload.memberId,
        timestamp: new Date(nowMs).toISOString(),
        stampsDelta: stamps,
        reason: (action.note ?? 'Verified QR check-in').trim() || 'Verified QR check-in',
        verifiedTokenNonce: check.payload.nonce,
        source: action.source ?? ('qr-scan' as const),
      };

      return {
        state: {
          ...state,
          memberPass: {
            ...state.memberPass,
            member: {
              ...state.memberPass.member,
              stampBalance: state.memberPass.member.stampBalance + stamps,
              lifetimeVisits: state.memberPass.member.lifetimeVisits + 1,
            },
            visits: [visit, ...state.memberPass.visits],
            consumedNonces: [check.payload.nonce, ...state.memberPass.consumedNonces].slice(0, 200),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'member-pass',
              action: 'qr_checkin_accepted',
              actor: 'barista',
              summary: `Accepted QR nonce ${check.payload.nonce} (+${stamps} stamp).`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Check-in verified (+${stamps} stamp).`,
      };
    }

    case 'MEMBER_MANUAL_STAMP': {
      const nowMs = action.nowMs ?? Date.now();
      const reason = action.reason.trim();
      if (!reason) {
        return { state, lastError: 'Manual stamp override requires a reason.', lastMessage: null };
      }
      const delta = Math.round(action.stampsDelta);
      if (delta === 0) {
        return { state, lastError: 'Stamp adjustment cannot be zero.', lastMessage: null };
      }
      const nextBalance = Math.max(0, state.memberPass.member.stampBalance + delta);
      const visit = {
        id: makeId('vis', nowMs, state.memberPass.visits.length + 1),
        memberId: state.memberPass.member.id,
        timestamp: new Date(nowMs).toISOString(),
        stampsDelta: nextBalance - state.memberPass.member.stampBalance,
        reason,
        verifiedTokenNonce: null,
        source: 'manual-override' as const,
      };

      return {
        state: {
          ...state,
          memberPass: {
            ...state.memberPass,
            member: {
              ...state.memberPass.member,
              stampBalance: nextBalance,
            },
            visits: [visit, ...state.memberPass.visits],
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'member-pass',
              action: 'manual_stamp_override',
              actor: 'barista',
              summary: `Adjusted stamps by ${visit.stampsDelta} (balance now ${nextBalance}).`,
              reason,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Stamp balance updated to ${nextBalance}.`,
      };
    }

    case 'MEMBER_REQUEST_REDEMPTION': {
      const nowMs = action.nowMs ?? Date.now();
      const reward = state.memberPass.rewards.find((r) => r.id === action.rewardId);
      if (!reward) return { state, lastError: 'Reward not found.', lastMessage: null };
      if (state.memberPass.member.stampBalance < reward.stampsCost) {
        return {
          state,
          lastError: `Need ${reward.stampsCost} stamps for ${reward.name} (current: ${state.memberPass.member.stampBalance}).`,
          lastMessage: null,
        };
      }

      const redemption = {
        id: makeId('rdm', nowMs, state.memberPass.redemptions.length + 1),
        rewardId: reward.id,
        rewardName: reward.name,
        stampsCost: reward.stampsCost,
        status: 'pending' as const,
        createdAt: new Date(nowMs).toISOString(),
        updatedAt: new Date(nowMs).toISOString(),
      };
      const visit = {
        id: makeId('vis', nowMs, state.memberPass.visits.length + 1),
        memberId: state.memberPass.member.id,
        timestamp: new Date(nowMs).toISOString(),
        stampsDelta: -reward.stampsCost,
        reason: `Redeemed: ${reward.name}`,
        verifiedTokenNonce: null,
        source: 'redemption' as const,
      };

      return {
        state: {
          ...state,
          memberPass: {
            ...state.memberPass,
            member: {
              ...state.memberPass.member,
              stampBalance: state.memberPass.member.stampBalance - reward.stampsCost,
            },
            redemptions: [redemption, ...state.memberPass.redemptions],
            visits: [visit, ...state.memberPass.visits],
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'member-pass',
              action: 'reward_redemption_requested',
              actor: 'member',
              summary: `Requested ${reward.name} (-${reward.stampsCost} stamps).`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Reward pending pickup: ${reward.name}.`,
      };
    }

    case 'MEMBER_UPDATE_REDEMPTION': {
      const nowMs = action.nowMs ?? Date.now();
      const target = state.memberPass.redemptions.find((r) => r.id === action.redemptionId);
      if (!target) return { state, lastError: 'Redemption record not found.', lastMessage: null };
      if (target.status !== 'pending') {
        return {
          state,
          lastError: `Redemption already finalized as ${target.status}.`,
          lastMessage: null,
        };
      }

      const refundStamps = action.status === 'cancelled' ? target.stampsCost : 0;

      return {
        state: {
          ...state,
          memberPass: {
            ...state.memberPass,
            member: {
              ...state.memberPass.member,
              stampBalance: state.memberPass.member.stampBalance + refundStamps,
            },
            redemptions: state.memberPass.redemptions.map((r) =>
              r.id === target.id
                ? { ...r, status: action.status, updatedAt: new Date(nowMs).toISOString() }
                : r
            ),
            visits:
              refundStamps > 0
                ? [
                    {
                      id: makeId('vis', nowMs, state.memberPass.visits.length + 1),
                      memberId: state.memberPass.member.id,
                      timestamp: new Date(nowMs).toISOString(),
                      stampsDelta: refundStamps,
                      reason: `Refunded cancelled redemption: ${target.rewardName}`,
                      verifiedTokenNonce: null,
                      source: 'redemption',
                    },
                    ...state.memberPass.visits,
                  ]
                : state.memberPass.visits,
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'member-pass',
              action: `reward_redemption_${action.status}`,
              actor: 'barista',
              summary: `Marked ${target.rewardName} as ${action.status}.`,
              reason: action.reason,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Redemption ${action.status}: ${target.rewardName}.`,
      };
    }

    /* --------------------- 5. Wholesale & GST Ledger --------------------- */
    case 'WHOLESALE_SUBMIT_INQUIRY': {
      const nowMs = action.nowMs ?? Date.now();
      const { businessName, contactName, contactEmail, gstin, stateCode, estimatedKgPerMonth } =
        action.input;
      if (businessName.trim().length < 2 || contactName.trim().length < 2) {
        return { state, lastError: 'Business name and contact name are required.', lastMessage: null };
      }
      if (!contactEmail.includes('@')) {
        return { state, lastError: 'Enter a valid contact email.', lastMessage: null };
      }
      if (gstin.trim().length < 5) {
        return { state, lastError: 'Enter a valid GSTIN (or demo placeholder).', lastMessage: null };
      }
      if (!Number.isFinite(estimatedKgPerMonth) || estimatedKgPerMonth <= 0) {
        return { state, lastError: 'Estimated kg/month must be greater than 0.', lastMessage: null };
      }

      const nextNum = 2601 + state.wholesale.inquiries.length;
      const inquiry: WholesaleInquiry = {
        id: makeId('inq', nowMs, nextNum),
        inquiryCode: `KORA-INQ-${nextNum}`,
        businessName: businessName.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        gstin: gstin.trim().toUpperCase(),
        stateCode: stateCode.trim() || state.tenant.stateCode,
        estimatedKgPerMonth: Math.round(estimatedKgPerMonth * 10) / 10,
        preferredProducts: action.input.preferredProducts.trim(),
        notes: (action.input.notes ?? '').trim(),
        status: 'new',
        createdAt: new Date(nowMs).toISOString(),
      };

      return {
        state: {
          ...state,
          wholesale: {
            ...state.wholesale,
            inquiries: [inquiry, ...state.wholesale.inquiries],
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'wholesale',
              action: 'inquiry_submitted',
              actor: 'guest',
              summary: `New B2B inquiry ${inquiry.inquiryCode} from ${inquiry.businessName}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Inquiry submitted: ${inquiry.inquiryCode}`,
      };
    }

    case 'WHOLESALE_UPDATE_INQUIRY_STATUS': {
      const nowMs = action.nowMs ?? Date.now();
      const target = state.wholesale.inquiries.find((i) => i.id === action.inquiryId);
      if (!target) return { state, lastError: 'Wholesale inquiry not found.', lastMessage: null };

      return {
        state: {
          ...state,
          wholesale: {
            ...state.wholesale,
            inquiries: state.wholesale.inquiries.map((i) =>
              i.id === action.inquiryId ? { ...i, status: action.status } : i
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'wholesale',
              action: 'inquiry_status_updated',
              actor: 'owner',
              summary: `${target.inquiryCode} status updated to ${action.status}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `${target.inquiryCode} marked ${action.status}.`,
      };
    }

    case 'WHOLESALE_CREATE_ORDER': {
      const nowMs = action.nowMs ?? Date.now();
      if (action.buyerName.trim().length < 2) {
        return { state, lastError: 'Buyer name is required.', lastMessage: null };
      }
      if (action.items.length === 0) {
        return { state, lastError: 'Add at least one line item.', lastMessage: null };
      }

      const seq = String(state.wholesale.orders.length + 1).padStart(2, '0');
      const order: WholesaleOrder = {
        id: makeId('ord', nowMs, state.wholesale.orders.length + 1),
        orderNumber: `KORA-WS-2612-${seq}`,
        invoiceNumber: null,
        buyerName: action.buyerName.trim(),
        buyerGstin: action.buyerGstin.trim().toUpperCase(),
        placeOfSupplyStateCode: action.placeOfSupplyStateCode.trim() || state.tenant.stateCode,
        status: 'queued',
        createdAt: new Date(nowMs).toISOString(),
        dueDate: action.dueDate,
        items: action.items,
      };

      return {
        state: {
          ...state,
          wholesale: {
            ...state.wholesale,
            orders: [order, ...state.wholesale.orders],
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'wholesale',
              action: 'order_created',
              actor: 'owner',
              summary: `Queued wholesale order ${order.orderNumber} for ${order.buyerName}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Order queued: ${order.orderNumber}`,
      };
    }

    case 'WHOLESALE_UPDATE_ORDER_STATUS': {
      const nowMs = action.nowMs ?? Date.now();
      const target = state.wholesale.orders.find((o) => o.id === action.orderId);
      if (!target) return { state, lastError: 'Wholesale order not found.', lastMessage: null };

      const invoiceNumber =
        action.status === 'invoiced' && !target.invoiceNumber
          ? `INV/26-27/${String(143 + state.wholesale.orders.length).padStart(4, '0')}`
          : target.invoiceNumber;

      return {
        state: {
          ...state,
          wholesale: {
            ...state.wholesale,
            orders: state.wholesale.orders.map((o) =>
              o.id === action.orderId ? { ...o, status: action.status, invoiceNumber } : o
            ),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'wholesale',
              action: 'order_status_updated',
              actor: 'owner',
              summary: `${target.orderNumber} -> ${action.status}${invoiceNumber ? ` (${invoiceNumber})` : ''}.`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `${target.orderNumber} updated to ${action.status}.`,
      };
    }

    /* ------------------- 6. Live Floor & Batch Status -------------------- */
    case 'LIVE_FLOOR_SET_OCCUPANCY': {
      const nowMs = action.nowMs ?? Date.now();
      const reason = action.reason.trim();
      if (!reason) {
        return { state, lastError: 'Occupancy override reason is required.', lastMessage: null };
      }

      const defaultGuests =
        action.occupancy === 'quiet'
          ? 9
          : action.occupancy === 'buzzing'
          ? 24
          : state.liveFloor.maxCapacity;
      const seatedGuests = Math.max(
        0,
        Math.min(state.liveFloor.maxCapacity, Math.round(action.seatedGuests ?? defaultGuests))
      );

      return {
        state: {
          ...state,
          liveFloor: {
            ...state.liveFloor,
            occupancy: action.occupancy,
            seatedGuests,
            overrideReason: reason,
            updatedAt: new Date(nowMs).toISOString(),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'live-floor',
              action: 'occupancy_updated',
              actor: 'barista',
              summary: `Floor set to ${action.occupancy} (${seatedGuests}/${state.liveFloor.maxCapacity}).`,
              reason,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `Occupancy set to ${action.occupancy}.`,
      };
    }

    case 'LIVE_FLOOR_SET_NOTE': {
      const nowMs = action.nowMs ?? Date.now();
      return {
        state: {
          ...state,
          liveFloor: {
            ...state.liveFloor,
            staffNote: action.note,
            updatedAt: new Date(nowMs).toISOString(),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'live-floor',
              action: 'staff_note_updated',
              actor: 'barista',
              summary: 'Updated front-desk staff note.',
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: 'Staff note saved.',
      };
    }

    case 'LIVE_FLOOR_ROLL_DROP': {
      const nowMs = action.nowMs ?? Date.now();
      const isRoast = action.kind === 'roast-batch';
      const currentDrop = isRoast ? state.liveFloor.nextRoastBatch : state.liveFloor.nextBakehouseDrop;
      const rolled = rollDropForward(
        {
          ...currentDrop,
          batchRef: action.batchRef?.trim() || currentDrop.batchRef,
        },
        nowMs
      );

      return {
        state: {
          ...state,
          liveFloor: {
            ...state.liveFloor,
            nextRoastBatch: isRoast ? rolled : state.liveFloor.nextRoastBatch,
            nextBakehouseDrop: isRoast ? state.liveFloor.nextBakehouseDrop : rolled,
            updatedAt: new Date(nowMs).toISOString(),
          },
          auditLog: appendAudit(
            state,
            {
              domain: 'live-floor',
              action: isRoast ? 'roast_batch_rolled' : 'bakehouse_drop_rolled',
              actor: 'barista',
              summary: `Scheduled next ${rolled.label}: ${rolled.batchRef} (${rolled.targetIso}).`,
            },
            nowMs
          ),
        },
        lastError: null,
        lastMessage: `${rolled.label} timer rolled forward.`,
      };
    }

    default:
      return { state, lastError: null, lastMessage: null };
  }
}
