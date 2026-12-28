import { useCallback } from 'react';
import { WALKTHROUGH_STOPS } from '../data/seed.ts';
import { useKoraStore } from '../store/koraStore.tsx';
import type { TransitionSource, WalkthroughStopId } from '../types/kora.ts';
import { getStopById } from '../utils/walkthrough.ts';

export function useWalkthrough() {
  const { state, dispatch } = useKoraStore();
  const walkthrough = state.walkthrough;
  const activeStop = getStopById(walkthrough.activeStopId);

  const setProgress = useCallback(
    (progress: number, source: TransitionSource = 'scroll') => {
      dispatch({ type: 'WALKTHROUGH_SET_PROGRESS', progress, source });
    },
    [dispatch]
  );

  const goToStop = useCallback(
    (stopId: WalkthroughStopId, source: TransitionSource = 'jump') => {
      dispatch({ type: 'WALKTHROUGH_JUMP_STOP', stopId, source });
    },
    [dispatch]
  );

  const nextStop = useCallback(
    (source: TransitionSource = 'step') => {
      dispatch({ type: 'WALKTHROUGH_STEP', delta: 1, source });
    },
    [dispatch]
  );

  const prevStop = useCallback(
    (source: TransitionSource = 'step') => {
      dispatch({ type: 'WALKTHROUGH_STEP', delta: -1, source });
    },
    [dispatch]
  );

  return {
    stops: WALKTHROUGH_STOPS,
    activeStop,
    ...walkthrough,
    canGoPrev: walkthrough.activeIndex > 0,
    canGoNext: walkthrough.activeIndex < WALKTHROUGH_STOPS.length - 1,
    setProgress,
    goToStop,
    nextStop,
    prevStop,
  };
}
