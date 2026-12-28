import { useCallback, useMemo } from 'react';
import { useKoraStore } from '../store/koraStore.tsx';
import type { BrewMethod } from '../types/kora.ts';
import { calculateBrewRatio } from '../utils/brew.ts';

export function useBaristaStudio() {
  const { state, dispatch } = useKoraStore();
  const { batches, activeBatchId, activeMethod, customDoseGrams, customOutputGrams, customRatio } =
    state.studio;

  const activeBatch = useMemo(
    () => batches.find((b) => b.id === activeBatchId) ?? batches[0]!,
    [batches, activeBatchId]
  );

  const methodDefaults = activeBatch.methodDefaults[activeMethod];

  const ratioResult = useMemo(
    () =>
      calculateBrewRatio({
        method: activeMethod,
        doseGrams: customDoseGrams ?? undefined,
        outputGrams: customOutputGrams ?? undefined,
        ratio: customRatio ?? undefined,
        defaults: methodDefaults,
      }),
    [activeMethod, customDoseGrams, customOutputGrams, customRatio, methodDefaults]
  );

  const selectBatch = useCallback(
    (batchId: string) => dispatch({ type: 'STUDIO_SELECT_BATCH', batchId }),
    [dispatch]
  );

  const selectMethod = useCallback(
    (method: BrewMethod) => dispatch({ type: 'STUDIO_SELECT_METHOD', method }),
    [dispatch]
  );

  const setDose = useCallback(
    (doseGrams: number | null) =>
      dispatch({ type: 'STUDIO_SET_OVERRIDES', doseGrams, outputGrams: null }),
    [dispatch]
  );

  const setOutput = useCallback(
    (outputGrams: number | null) =>
      dispatch({ type: 'STUDIO_SET_OVERRIDES', outputGrams, doseGrams: null }),
    [dispatch]
  );

  const setRatio = useCallback(
    (ratio: number | null) => dispatch({ type: 'STUDIO_SET_OVERRIDES', ratio }),
    [dispatch]
  );

  const resetOverrides = useCallback(
    () =>
      dispatch({
        type: 'STUDIO_SET_OVERRIDES',
        doseGrams: null,
        outputGrams: null,
        ratio: null,
      }),
    [dispatch]
  );

  return {
    batches,
    activeBatch,
    activeMethod,
    methodDefaults,
    ratioResult,
    customDoseGrams,
    customOutputGrams,
    customRatio,
    selectBatch,
    selectMethod,
    setDose,
    setOutput,
    setRatio,
    resetOverrides,
  };
}
