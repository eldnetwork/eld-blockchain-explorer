import { historyFloorFromSummary } from '../utils/historyFloor';
import useChainSummary from './useChainSummary';

/**
 * Lowest listable chain height after Tendermint summary prune (`end_height + 1`).
 * Reads the shared {@link useChainSummary} store (same snapshot as SummaryWidget).
 */
function useHistoryFloor() {
  const { summary, error, ready, isInitialLoad } = useChainSummary();
  const historyFloor = historyFloorFromSummary(summary);
  const end = Number(summary?.end_height);

  return {
    historyFloor,
    /** `null` when there is no summary header yet. */
    summaryEndHeight: Number.isFinite(end) && end >= 0 ? Math.floor(end) : null,
    summary,
    error,
    isInitialLoad,
    ready,
  };
}

export default useHistoryFloor;
