import { useCallback, useEffect, useState } from 'react';
import type { BrewMethod, BrewTimerState } from '../types/kora.ts';
import {
  createInitialTimer,
  formatSecondsClock,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer,
} from '../utils/brew.ts';

/**
 * Headless pour/brew timer controller.
 * Provides pure state + actions without imposing UI markup or styling.
 */
export function useBrewTimer(method: BrewMethod, targetSeconds: number) {
  const [timer, setTimer] = useState<BrewTimerState>(() =>
    createInitialTimer(method, targetSeconds)
  );

  useEffect(() => {
    setTimer(createInitialTimer(method, targetSeconds));
  }, [method, targetSeconds]);

  useEffect(() => {
    if (timer.phase !== 'running') return;
    const id = window.setInterval(() => {
      setTimer((prev) => tickTimer(prev, Date.now()));
    }, 200);
    return () => window.clearInterval(id);
  }, [timer.phase]);

  const start = useCallback(() => {
    setTimer((prev) => startTimer(prev, Date.now()));
  }, []);

  const pause = useCallback(() => {
    setTimer((prev) => pauseTimer(prev, Date.now()));
  }, []);

  const reset = useCallback(() => {
    setTimer((prev) => resetTimer(prev));
  }, []);

  return {
    ...timer,
    elapsedFormatted: formatSecondsClock(timer.elapsedSeconds),
    remainingFormatted: formatSecondsClock(timer.remainingSeconds),
    targetFormatted: formatSecondsClock(timer.targetSeconds),
    progress:
      timer.targetSeconds > 0
        ? Math.min(1, timer.elapsedSeconds / timer.targetSeconds)
        : 0,
    start,
    pause,
    reset,
  };
}
