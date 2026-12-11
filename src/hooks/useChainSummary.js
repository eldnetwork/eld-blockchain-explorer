import { useSyncExternalStore } from 'react';
import {
  getChainSummaryServerSnapshot,
  getChainSummarySnapshot,
  subscribeChainSummary,
} from '../stores/summaryStore';

/**
 * Shared Tendermint `summary` header for the whole tab.
 * One poll in `summaryStore`; SummaryWidget and list floors all read this.
 */
function useChainSummary() {
  const snapshot = useSyncExternalStore(
    subscribeChainSummary,
    getChainSummarySnapshot,
    getChainSummaryServerSnapshot,
  );

  return {
    summary: snapshot.summary,
    error: snapshot.error,
    ready: snapshot.ready,
    /** True until the first summary attempt finishes. */
    isInitialLoad: !snapshot.ready,
  };
}

export default useChainSummary;
