import { indexerGet, isAbortError } from '../api';
import { applyRetainedHeightPage, isRetainedHeight } from '../utils/historyFloor';
import useAsyncResource from './useAsyncResource';
import useHistoryFloor from './useHistoryFloor';

const PAGE_LIMIT = 50;
/** Safety cap ~10k txs for one account fetch. */
const MAX_PAGES = 200;

/**
 * Filtered `/transactions?sender=` omits `pagination.total`. Page with `has_next` + `after_*` only.
 */
async function fetchSenderPage(senderAddress, continuation, { signal } = {}) {
  const params = new URLSearchParams({
    limit: String(PAGE_LIMIT),
  });
  params.set('sender', senderAddress);
  if (continuation != null) {
    params.set('after_height', String(continuation.after_height));
    params.set('after_index', String(continuation.after_index));
  }
  return indexerGet(`/transactions?${params}`, { signal });
}

/**
 * Load sender txs that sit at/above the summary history floor.
 *
 * @param {string} senderAddress
 * @param {number} historyFloor
 * @param {AbortSignal} signal
 */
async function fetchAllSenderTransactions(senderAddress, historyFloor, signal) {
  const aggregated = [];
  let continuation = null;
  let pages = 0;

  while (pages < MAX_PAGES) {
    const data = await fetchSenderPage(senderAddress, continuation, { signal });
    if (signal.aborted) {
      throw new DOMException('The operation was aborted.', 'AbortError');
    }
    pages += 1;

    const batch = Array.isArray(data.transactions)
      ? data.transactions
      : Array.isArray(data)
        ? data
        : null;
    if (!batch) {
      throw new Error('Invalid response format');
    }

    const { rows, hasOlder } = applyRetainedHeightPage(
      batch,
      batch.length > 0 && data.pagination != null ? Boolean(data.pagination.has_next) : false,
      (tx) => tx.block_height,
      historyFloor,
    );
    aggregated.push(...rows);

    if (!hasOlder) break;

    const last = rows[rows.length - 1];
    if (!isRetainedHeight(last?.block_height, historyFloor)) break;
    continuation = {
      after_height: last.block_height,
      after_index: last.block_index,
    };
  }

  aggregated.sort((a, b) => {
    const ha = a.block_height ?? 0;
    const hb = b.block_height ?? 0;
    if (hb !== ha) return hb - ha;
    const ia = a.block_index ?? 0;
    const ib = b.block_index ?? 0;
    return ib - ia;
  });

  return aggregated;
}

function useTransactionsBySender(senderAddress) {
  const { historyFloor, ready: floorReady } = useHistoryFloor();
  const {
    data: transactions,
    loading,
    error,
    isInitialLoad,
  } = useAsyncResource({
    enabled: Boolean(senderAddress) && floorReady,
    fetcher: async (signal) => {
      try {
        return await fetchAllSenderTransactions(senderAddress, historyFloor, signal);
      } catch (err) {
        if (isAbortError(err)) throw err;
        if (err instanceof Error && err.message === 'Invalid response format') throw err;
        throw new Error(
          'Failed to fetch transactions: ' + (err instanceof Error ? err.message : String(err)),
        );
      }
    },
    deps: [senderAddress, historyFloor],
    initialData: [],
  });

  return {
    transactions: transactions ?? [],
    loading: !floorReady || loading,
    error,
    isInitialLoad: !floorReady || isInitialLoad,
  };
}

export default useTransactionsBySender;
