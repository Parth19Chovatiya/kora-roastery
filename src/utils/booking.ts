import type {
  BookingInput,
  BookingKind,
  BookingRecord,
  SubscriptionFrequency,
  TimeSlotDefinition,
} from '../types/kora.ts';

function shortHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

export function generateConfirmationId(kind: BookingKind, seed: string): string {
  const prefix = kind === 'tasting-bar' ? 'KORA-TB' : 'KORA-CF';
  return `${prefix}-${shortHash(seed)}`;
}

export function getSlotRemainingCapacity(
  slot: TimeSlotDefinition,
  date: string,
  bookings: readonly BookingRecord[]
): number {
  const reserved = bookings
    .filter((b) => b.status === 'confirmed' && b.slotId === slot.id && b.date === date)
    .reduce((sum, b) => sum + b.partySize, 0);
  return Math.max(0, slot.capacity - reserved);
}

export function validateBookingInput(
  input: BookingInput,
  slots: readonly TimeSlotDefinition[],
  existingBookings: readonly BookingRecord[]
): { ok: true; slot: TimeSlotDefinition } | { ok: false; error: string } {
  const slot = slots.find((s) => s.id === input.slotId && s.kind === input.kind);
  if (!slot) return { ok: false, error: 'Selected slot does not match booking type.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { ok: false, error: 'Date must use YYYY-MM-DD format.' };
  }
  if (!Number.isInteger(input.partySize) || input.partySize < 1 || input.partySize > 8) {
    return { ok: false, error: 'Party size must be a whole number between 1 and 8.' };
  }
  if (input.guestName.trim().length < 2) {
    return { ok: false, error: 'Guest name must be at least 2 characters.' };
  }
  if (input.guestContact.trim().length < 4) {
    return { ok: false, error: 'Guest contact is required.' };
  }

  const remaining = getSlotRemainingCapacity(slot, input.date, existingBookings);
  if (input.partySize > remaining) {
    return {
      ok: false,
      error: `Only ${remaining} seat(s) left for ${slot.label} on ${input.date}.`,
    };
  }

  return { ok: true, slot };
}

export function estimateMonthlySubscriptionCost(
  priceInr: number,
  frequency: SubscriptionFrequency
): number {
  const safePrice = Math.max(0, Number.isFinite(priceInr) ? priceInr : 0);
  const deliveriesPerMonth =
    frequency === 'weekly' ? 4 : frequency === 'biweekly' ? 2 : 1;
  return Math.round(safePrice * deliveriesPerMonth * 100) / 100;
}
