import type { OfflineQueueEntry } from '../types/kora.ts';

const DB_NAME = 'kora_roastery_offline_v1';
const STORE_NAME = 'checkin_queue';

let memoryFallback: OfflineQueueEntry[] = [];

function canUseIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB queue.'));
  });
}

export async function enqueueOfflineCheckIn(entry: OfflineQueueEntry): Promise<void> {
  if (!canUseIndexedDb()) {
    memoryFallback = [entry, ...memoryFallback];
    return;
  }
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to enqueue offline check-in.'));
  });
}

export async function listOfflineCheckIns(): Promise<OfflineQueueEntry[]> {
  if (!canUseIndexedDb()) {
    return [...memoryFallback];
  }
  const db = await openQueueDb();
  return new Promise<OfflineQueueEntry[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as OfflineQueueEntry[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error('Failed to read offline check-in queue.'));
  });
}

export async function markOfflineCheckInSynced(id: string): Promise<void> {
  if (!canUseIndexedDb()) {
    memoryFallback = memoryFallback.map((e) => (e.id === id ? { ...e, synced: true } : e));
    return;
  }
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      const existing = req.result as OfflineQueueEntry | undefined;
      if (existing) store.put({ ...existing, synced: true });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to mark offline entry synced.'));
  });
}

export async function clearOfflineCheckInQueue(): Promise<void> {
  memoryFallback = [];
  if (!canUseIndexedDb()) return;
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear offline check-in queue.'));
  });
}
