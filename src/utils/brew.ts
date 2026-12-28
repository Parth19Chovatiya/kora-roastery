import type {
  BrewTimerState,
  RatioCalculationInput,
  RatioCalculationResult,
} from '../types/kora.ts';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateBrewRatio(input: RatioCalculationInput): RatioCalculationResult {
  const { defaults } = input;
  const ratio =
    input.ratio && Number.isFinite(input.ratio) && input.ratio > 0
      ? input.ratio
      : defaults.defaultRatio;

  let doseGrams: number;
  let outputGrams: number;

  if (input.outputGrams && Number.isFinite(input.outputGrams) && input.outputGrams > 0 && !input.doseGrams) {
    outputGrams = input.outputGrams;
    doseGrams = outputGrams / ratio;
  } else {
    doseGrams =
      input.doseGrams && Number.isFinite(input.doseGrams) && input.doseGrams > 0
        ? input.doseGrams
        : defaults.defaultDoseGrams;
    outputGrams = doseGrams * ratio;
  }

  const bloomGrams =
    defaults.bloomMultiplier > 0 ? round1(doseGrams * defaults.bloomMultiplier) : 0;

  return {
    method: input.method,
    doseGrams: round1(doseGrams),
    outputGrams: round1(outputGrams),
    ratio: round1(ratio),
    bloomGrams,
    waterTempC: defaults.waterTempC,
    grindSetting: defaults.grindSetting,
    targetTimeSeconds: defaults.targetTimeSeconds,
  };
}

export function createInitialTimer(method: BrewTimerState['method'], targetSeconds: number): BrewTimerState {
  const safeTarget = Math.max(1, Math.round(targetSeconds));
  return {
    method,
    targetSeconds: safeTarget,
    elapsedSeconds: 0,
    remainingSeconds: safeTarget,
    phase: 'idle',
    startedAtMs: null,
    accumulatedMs: 0,
  };
}

export function startTimer(state: BrewTimerState, nowMs: number): BrewTimerState {
  if (state.phase === 'running') return state;
  if (state.phase === 'completed') {
    return {
      ...state,
      phase: 'running',
      startedAtMs: nowMs,
      accumulatedMs: 0,
      elapsedSeconds: 0,
      remainingSeconds: state.targetSeconds,
    };
  }
  return {
    ...state,
    phase: 'running',
    startedAtMs: nowMs,
  };
}

export function tickTimer(state: BrewTimerState, nowMs: number): BrewTimerState {
  if (state.phase !== 'running' || state.startedAtMs === null) return state;
  const totalElapsedMs = state.accumulatedMs + Math.max(0, nowMs - state.startedAtMs);
  const elapsedSeconds = Math.floor(totalElapsedMs / 1000);
  const remainingSeconds = Math.max(0, state.targetSeconds - elapsedSeconds);
  const isCompleted = remainingSeconds === 0;

  return {
    ...state,
    elapsedSeconds: isCompleted ? state.targetSeconds : elapsedSeconds,
    remainingSeconds,
    phase: isCompleted ? 'completed' : 'running',
    startedAtMs: isCompleted ? null : state.startedAtMs,
    accumulatedMs: isCompleted ? state.targetSeconds * 1000 : state.accumulatedMs,
  };
}

export function pauseTimer(state: BrewTimerState, nowMs: number): BrewTimerState {
  if (state.phase !== 'running' || state.startedAtMs === null) return state;
  const accumulatedMs = state.accumulatedMs + Math.max(0, nowMs - state.startedAtMs);
  const elapsedSeconds = Math.min(state.targetSeconds, Math.floor(accumulatedMs / 1000));
  const remainingSeconds = Math.max(0, state.targetSeconds - elapsedSeconds);
  return {
    ...state,
    phase: remainingSeconds === 0 ? 'completed' : 'paused',
    startedAtMs: null,
    accumulatedMs,
    elapsedSeconds,
    remainingSeconds,
  };
}

export function resetTimer(state: BrewTimerState): BrewTimerState {
  return createInitialTimer(state.method, state.targetSeconds);
}

export function formatSecondsClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
