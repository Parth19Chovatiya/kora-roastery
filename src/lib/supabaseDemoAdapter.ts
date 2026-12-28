import type { KoraStoreState } from '../types/kora.ts';

export const KORA_STORAGE_KEY = 'kora_roastery_sbr_state_v1';

export interface SupabaseDemoStatus {
  mode: 'local-demo' | 'remote-configured';
  demoMode: boolean;
  tenantSlug: string;
  hasUrl: boolean;
  hasPublishableKey: boolean;
}

function readEnv(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (metaEnv?.[key] ?? '').trim();
  } catch {
    return '';
  }
}

export function getDemoStorageStatus(): SupabaseDemoStatus {
  const url = readEnv('VITE_SUPABASE_URL');
  const key = readEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  const tenantSlug = readEnv('VITE_TENANT_SLUG') || 'kora-roastery-sbr';
  const configured = Boolean(url && key);

  return {
    mode: configured ? 'remote-configured' : 'local-demo',
    demoMode: true, // Strictly local demo mode in this milestone
    tenantSlug,
    hasUrl: Boolean(url),
    hasPublishableKey: Boolean(key),
  };
}

export function loadDemoState(): KoraStoreState | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KORA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<KoraStoreState>;
    if (parsed.version !== 1 || !parsed.tenant || !parsed.walkthrough || !parsed.bookings) {
      return null;
    }
    return parsed as KoraStoreState;
  } catch {
    return null;
  }
}

export function saveDemoState(state: KoraStoreState): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(KORA_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browser contexts.
  }
}

export function clearDemoState(): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.removeItem(KORA_STORAGE_KEY);
  } catch {
    // No-op
  }
}
