import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { createSeedState } from '../data/seed.ts';
import type { KoraStoreState } from '../types/kora.ts';
import { koraReducer, type KoraAction, type KoraReducerResult } from './koraReducer.ts';
import { getDemoStorageStatus, loadDemoState, saveDemoState } from '../lib/supabaseDemoAdapter.ts';

interface KoraStoreContextValue {
  state: KoraStoreState;
  lastError: string | null;
  lastMessage: string | null;
  demoMode: boolean;
  dispatch: (action: KoraAction) => void;
}

const KoraStoreContext = createContext<KoraStoreContextValue | null>(null);

function initReducer(): KoraReducerResult {
  const persisted = loadDemoState();
  return {
    state: persisted ?? createSeedState(),
    lastError: null,
    lastMessage: null,
  };
}

function reduceStore(prev: KoraReducerResult, action: KoraAction): KoraReducerResult {
  return koraReducer(prev.state, action);
}

export function KoraStoreProvider({ children }: { children: ReactNode }) {
  const [result, dispatch] = useReducer(reduceStore, undefined, initReducer);

  useEffect(() => {
    saveDemoState(result.state);
  }, [result.state]);

  const value = useMemo<KoraStoreContextValue>(() => {
    const status = getDemoStorageStatus();
    return {
      state: result.state,
      lastError: result.lastError,
      lastMessage: result.lastMessage,
      demoMode: status.demoMode,
      dispatch,
    };
  }, [result]);

  return <KoraStoreContext.Provider value={value}>{children}</KoraStoreContext.Provider>;
}

export function useKoraStore(): KoraStoreContextValue {
  const ctx = useContext(KoraStoreContext);
  if (!ctx) {
    throw new Error('useKoraStore must be used inside <KoraStoreProvider>.');
  }
  return ctx;
}
