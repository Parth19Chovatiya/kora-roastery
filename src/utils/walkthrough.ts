import { WALKTHROUGH_STOPS } from '../data/seed.ts';
import type {
  TransitionDirection,
  TransitionSource,
  WalkthroughState,
  WalkthroughStop,
  WalkthroughStopId,
} from '../types/kora.ts';

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function getStopById(stopId: WalkthroughStopId): WalkthroughStop {
  return WALKTHROUGH_STOPS.find((stop) => stop.id === stopId) ?? WALKTHROUGH_STOPS[0]!;
}

export function getStopByIndex(index: number): WalkthroughStop {
  const clamped = Math.max(0, Math.min(WALKTHROUGH_STOPS.length - 1, Math.round(index)));
  return WALKTHROUGH_STOPS[clamped]!;
}

export function resolveStopFromProgress(rawProgress: number): {
  stop: WalkthroughStop;
  progress: number;
  localProgress: number;
} {
  const progress = clampProgress(rawProgress);
  const stop =
    WALKTHROUGH_STOPS.find((candidate, i) => {
      const [start, end] = candidate.scrollRange;
      const isLast = i === WALKTHROUGH_STOPS.length - 1;
      return isLast ? progress >= start && progress <= end : progress >= start && progress < end;
    }) ?? WALKTHROUGH_STOPS[WALKTHROUGH_STOPS.length - 1]!;

  const [start, end] = stop.scrollRange;
  const span = Math.max(0.0001, end - start);
  const localProgress = clampProgress((progress - start) / span);

  return { stop, progress, localProgress };
}

export function computeDirection(prevProgress: number, nextProgress: number): TransitionDirection {
  const delta = nextProgress - prevProgress;
  if (Math.abs(delta) < 1e-6) return 'none';
  return delta > 0 ? 'forward' : 'backward';
}

export function transitionWalkthroughByProgress(
  prev: WalkthroughState,
  rawProgress: number,
  source: TransitionSource,
  nowIso: string = new Date().toISOString()
): WalkthroughState {
  const { stop, progress, localProgress } = resolveStopFromProgress(rawProgress);
  const direction = computeDirection(prev.progress, progress);

  return {
    activeStopId: stop.id,
    activeIndex: stop.index,
    progress,
    localProgress,
    direction,
    lastTransitionSource: source,
    transitionCount: direction === 'none' && stop.id === prev.activeStopId ? prev.transitionCount : prev.transitionCount + 1,
    updatedAt: nowIso,
  };
}

export function transitionWalkthroughToStop(
  prev: WalkthroughState,
  stopId: WalkthroughStopId,
  source: TransitionSource = 'jump',
  nowIso: string = new Date().toISOString()
): WalkthroughState {
  const stop = getStopById(stopId);
  return transitionWalkthroughByProgress(prev, stop.anchorProgress, source, nowIso);
}

export function stepWalkthrough(
  prev: WalkthroughState,
  delta: -1 | 1,
  source: TransitionSource = 'step',
  nowIso: string = new Date().toISOString()
): WalkthroughState {
  const target = getStopByIndex(prev.activeIndex + delta);
  return transitionWalkthroughByProgress(prev, target.anchorProgress, source, nowIso);
}
