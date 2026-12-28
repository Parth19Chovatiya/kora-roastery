import { useCallback, useEffect, useMemo, useState } from 'react';
import { useKoraStore } from '../store/koraStore.tsx';
import type { OccupancyLevel } from '../types/kora.ts';
import { computeCountdown } from '../utils/countdown.ts';

export function useLiveFloor() {
  const { state, dispatch, lastError, lastMessage } = useKoraStore();
  const { liveFloor } = state;
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const roastCountdown = useMemo(
    () => computeCountdown(liveFloor.nextRoastBatch, nowMs),
    [liveFloor.nextRoastBatch, nowMs]
  );

  const bakehouseCountdown = useMemo(
    () => computeCountdown(liveFloor.nextBakehouseDrop, nowMs),
    [liveFloor.nextBakehouseDrop, nowMs]
  );

  const setOccupancy = useCallback(
    (occupancy: OccupancyLevel, reason: string, seatedGuests?: number) =>
      dispatch({ type: 'LIVE_FLOOR_SET_OCCUPANCY', occupancy, reason, seatedGuests }),
    [dispatch]
  );

  const setStaffNote = useCallback(
    (note: string) => dispatch({ type: 'LIVE_FLOOR_SET_NOTE', note }),
    [dispatch]
  );

  const rollNextRoastBatch = useCallback(
    (batchRef?: string) =>
      dispatch({ type: 'LIVE_FLOOR_ROLL_DROP', kind: 'roast-batch', batchRef }),
    [dispatch]
  );

  const rollNextBakehouseDrop = useCallback(
    (batchRef?: string) =>
      dispatch({ type: 'LIVE_FLOOR_ROLL_DROP', kind: 'bakehouse-drop', batchRef }),
    [dispatch]
  );

  return {
    ...liveFloor,
    roastCountdown,
    bakehouseCountdown,
    lastError,
    lastMessage,
    setOccupancy,
    setStaffNote,
    rollNextRoastBatch,
    rollNextBakehouseDrop,
  };
}
