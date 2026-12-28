import type { BatchCountdownSnapshot, ScheduleDrop } from '../types/kora.ts';

export function computeCountdown(drop: ScheduleDrop, nowMs: number = Date.now()): BatchCountdownSnapshot {
  const targetMs = Date.parse(drop.targetIso);
  const remainingMs = Number.isFinite(targetMs) ? Math.max(0, targetMs - nowMs) : 0;
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const isDue = remainingMs <= 0;

  return {
    id: drop.id,
    label: drop.label,
    batchRef: drop.batchRef,
    remainingMs,
    totalSeconds,
    hours,
    minutes,
    seconds,
    isDue,
    formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
  };
}

export function rollDropForward(drop: ScheduleDrop, nowMs: number = Date.now()): ScheduleDrop {
  return {
    ...drop,
    targetIso: new Date(nowMs + drop.intervalMinutes * 60 * 1000).toISOString(),
  };
}
