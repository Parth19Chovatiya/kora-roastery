import { useCallback, useEffect, useMemo, useState } from 'react';
import { useKoraStore } from '../store/koraStore.tsx';
import type { OfflineQueueEntry, RedemptionStatus } from '../types/kora.ts';
import {
  clearOfflineCheckInQueue,
  enqueueOfflineCheckIn,
  listOfflineCheckIns,
  markOfflineCheckInSynced,
} from '../utils/offlineQueue.ts';
import { buildMemberQrPayload, serializeQrPayload } from '../utils/qr.ts';

export function useMemberPass() {
  const { state, dispatch, lastError, lastMessage } = useKoraStore();
  const { member, visits, rewards, redemptions, consumedNonces, ttlSeconds } = state.memberPass;
  const [nonceCounter, setNonceCounter] = useState(0);
  const [issuedAtMs, setIssuedAtMs] = useState(() => Date.now());
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueEntry[]>([]);

  useEffect(() => {
    listOfflineCheckIns().then(setOfflineQueue).catch(() => {});
  }, []);

  const refreshQueue = useCallback(async () => {
    const items = await listOfflineCheckIns();
    setOfflineQueue(items);
  }, []);

  const rotateToken = useCallback(() => {
    setNonceCounter((c) => c + 1);
    setIssuedAtMs(Date.now());
  }, []);

  const qrPayload = useMemo(
    () =>
      buildMemberQrPayload({
        tenantSlug: state.tenant.tenantSlug,
        member,
        nowMs: issuedAtMs,
        ttlSeconds,
        nonceCounter,
      }),
    [state.tenant.tenantSlug, member, issuedAtMs, ttlSeconds, nonceCounter]
  );

  const qrSerialized = useMemo(() => serializeQrPayload(qrPayload), [qrPayload]);

  const verifyCheckIn = useCallback(
    (rawPayload: string, stampsToAdd = 1, note = 'Bar check-in') => {
      dispatch({ type: 'MEMBER_VERIFY_QR_CHECKIN', rawPayload, stampsToAdd, note });
    },
    [dispatch]
  );

  const addManualStamp = useCallback(
    (stampsDelta: number, reason: string) => {
      dispatch({ type: 'MEMBER_MANUAL_STAMP', stampsDelta, reason });
    },
    [dispatch]
  );

  const requestRedemption = useCallback(
    (rewardId: string) => dispatch({ type: 'MEMBER_REQUEST_REDEMPTION', rewardId }),
    [dispatch]
  );

  const updateRedemptionStatus = useCallback(
    (redemptionId: string, status: RedemptionStatus, reason?: string) =>
      dispatch({ type: 'MEMBER_UPDATE_REDEMPTION', redemptionId, status, reason }),
    [dispatch]
  );

  const queueOfflineCheckIn = useCallback(
    async (rawPayload: string, stampsToAdd = 1, note = 'Queued offline scan') => {
      const entry: OfflineQueueEntry = {
        id: `off-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        rawPayload,
        queuedAt: new Date().toISOString(),
        stampsToAdd,
        note,
        synced: false,
      };
      await enqueueOfflineCheckIn(entry);
      await refreshQueue();
    },
    [refreshQueue]
  );

  const syncOfflineQueue = useCallback(async () => {
    const entries = await listOfflineCheckIns();
    for (const entry of entries) {
      if (!entry.synced) {
        dispatch({
          type: 'MEMBER_VERIFY_QR_CHECKIN',
          rawPayload: entry.rawPayload,
          stampsToAdd: entry.stampsToAdd,
          note: entry.note,
          source: 'offline-sync',
        });
        await markOfflineCheckInSynced(entry.id);
      }
    }
    await refreshQueue();
  }, [dispatch, refreshQueue]);

  const clearOfflineQueue = useCallback(async () => {
    await clearOfflineCheckInQueue();
    await refreshQueue();
  }, [refreshQueue]);

  return {
    member,
    visits,
    rewards,
    redemptions,
    consumedNonces,
    ttlSeconds,
    qrPayload,
    qrSerialized,
    offlineQueue,
    lastError,
    lastMessage,
    rotateToken,
    verifyCheckIn,
    addManualStamp,
    requestRedemption,
    updateRedemptionStatus,
    queueOfflineCheckIn,
    syncOfflineQueue,
    clearOfflineQueue,
  };
}
