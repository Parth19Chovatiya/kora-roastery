import { useCallback, useMemo } from 'react';
import { useKoraStore } from '../store/koraStore.tsx';
import type { BookingInput, SubscriptionFrequency } from '../types/kora.ts';
import { estimateMonthlySubscriptionCost, getSlotRemainingCapacity } from '../utils/booking.ts';

export function useBookings() {
  const { state, dispatch, lastError, lastMessage } = useKoraStore();
  const { slots, bookings, plans, ownerMode } = state.bookings;

  const createBooking = useCallback(
    (input: BookingInput) => dispatch({ type: 'BOOKING_CREATE', input }),
    [dispatch]
  );

  const cancelBooking = useCallback(
    (bookingId: string, reason: string) => dispatch({ type: 'BOOKING_CANCEL', bookingId, reason }),
    [dispatch]
  );

  const setSubscriptionFrequency = useCallback(
    (planId: string, frequency: SubscriptionFrequency) =>
      dispatch({ type: 'SUBSCRIPTION_SET_FREQUENCY', planId, frequency }),
    [dispatch]
  );

  const toggleSubscriptionPause = useCallback(
    (planId: string) => dispatch({ type: 'SUBSCRIPTION_TOGGLE_PAUSE', planId }),
    [dispatch]
  );

  const setSubscriptionGrind = useCallback(
    (planId: string, grindProfile: 'whole-bean' | 'pour-over' | 'espresso' | 'aeropress') =>
      dispatch({ type: 'SUBSCRIPTION_SET_GRIND', planId, grindProfile }),
    [dispatch]
  );

  const setOwnerMode = useCallback(
    (enabled: boolean) => dispatch({ type: 'SUBSCRIPTION_OWNER_MODE', enabled }),
    [dispatch]
  );

  const updatePlanPrice = useCallback(
    (planId: string, priceInr: number, reason: string) =>
      dispatch({ type: 'SUBSCRIPTION_UPDATE_PRICE', planId, priceInr, reason }),
    [dispatch]
  );

  const getRemainingSeats = useCallback(
    (slotId: string, date: string) => {
      const slot = slots.find((s) => s.id === slotId);
      if (!slot) return 0;
      return getSlotRemainingCapacity(slot, date, bookings);
    },
    [slots, bookings]
  );

  const activeMonthlyTotalInr = useMemo(
    () =>
      plans
        .filter((p) => p.status === 'active')
        .reduce((sum, p) => sum + estimateMonthlySubscriptionCost(p.priceInr, p.frequency), 0),
    [plans]
  );

  return {
    slots,
    bookings,
    plans,
    ownerMode,
    activeMonthlyTotalInr,
    lastError,
    lastMessage,
    getRemainingSeats,
    estimateMonthlySubscriptionCost,
    createBooking,
    cancelBooking,
    setSubscriptionFrequency,
    toggleSubscriptionPause,
    setSubscriptionGrind,
    setOwnerMode,
    updatePlanPrice,
  };
}
