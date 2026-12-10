import { useState, useEffect, useCallback, useRef } from 'react';
import { indexerGet, isAbortError } from '../api';
import useLatestHeight from './useLatestHeight';
import useOnHeightChange from './useOnHeightChange';
import usePageVisible from './usePageVisible';

const DEFAULT_PAGE_SIZE = 20;

/** @typedef {{ after_height: number, after_index: number } | null} Continuation */

function transactionsQueryParams(limit, continuation) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (continuation != null) {
    params.set('after_height', String(continuation.after_height));
    params.set('after_index', String(continuation.after_index));
  }
  return params;
}

async function fetchTransactionsPage(limit, continuation, { signal } = {}) {
  const params = transactionsQueryParams(limit, continuation);
  const data = await indexerGet(`/transactions?${params}`, { signal });

  if (!data.transactions || !Array.isArray(data.transactions)) {
    throw new Error('Invalid response format');
  }
  if (!data.pagination) {
    throw new Error('Missing pagination in response');
  }

  const sorted = [...data.transactions].sort((a, b) => {
    const ha = a.block_height ?? 0;
    const hb = b.block_height ?? 0;
    if (hb !== ha) return hb - ha;
    const ia = a.block_index ?? 0;
    const ib = b.block_index ?? 0;
    return ib - ia;
  });

  return {
    transactions: sorted,
    pagination: data.pagination,
  };
}

/**
 * Chronological GET /transactions (unfiltered home list).
 * First page omits after_*; older pages send after_* from the last row.
 * Pages move with `has_next` only. There is no jump to the oldest page.
 *
 * @param {number} pageSize
 */
function continuationKey(continuation) {
  if (continuation == null) return 'root';
  return `${continuation.after_height}:${continuation.after_index}`;
}

function useTransactions(pageSize = DEFAULT_PAGE_SIZE) {
  const latestHeight = useLatestHeight();
  const pageVisible = usePageVisible();
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    limit: pageSize,
    has_next: false,
    /** @type {number | null} */
    total: null,
  });
  /** `boundaries[i]` — continuation tuple for fetching slice `i` (`boundaries[0]` is always null). */
  const [boundaries, setBoundaries] = useState(/** @type {Continuation[]} */ ([null]));
  const [activePage, setActivePage] = useState(0);
  const [resolvedKey, setResolvedKey] = useState(null);
  const [error, setError] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const pageSizeRef = useRef(pageSize);
  pageSizeRef.current = pageSize;

  const loadPage = useCallback(async (continuation, isRefresh = false, signal) => {
    try {
      const lim = pageSizeRef.current;
      const { transactions: txs, pagination: pag } = await fetchTransactionsPage(
        lim,
        continuation,
        {
          signal,
        },
      );
      if (signal?.aborted) return;
      setTransactions(txs);
      setPagination({
        limit: pag.limit ?? lim,
        has_next: Boolean(pag.has_next),
        total: pag.total == null ? null : Number(pag.total),
      });
      setError(null);
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setError(err instanceof Error ? err.message : String(err));
      setTransactions([]);
    } finally {
      if (!isRefresh && !signal?.aborted) {
        setIsInitialLoad(false);
        setResolvedKey(continuationKey(continuation));
      }
    }
  }, []);

  const continuation = boundaries[activePage] ?? null;
  const requestKey = continuationKey(continuation);
  const loading = resolvedKey !== requestKey;
  const visibleError = resolvedKey === requestKey ? error : null;

  useEffect(() => {
    const ac = new AbortController();
    loadPage(continuation, false, ac.signal);
    return () => ac.abort();
  }, [activePage, continuation, loadPage]);

  useOnHeightChange(latestHeight, pageVisible && activePage === 0, () => {
    const ac = new AbortController();
    loadPage(continuation, true, ac.signal);
    return () => ac.abort();
  });

  const goOlder = useCallback(() => {
    if (!transactions.length || !pagination.has_next) return;
    const last = transactions[transactions.length - 1];
    const nextBoundary = {
      after_height: last.block_height,
      after_index: last.block_index,
    };
    const nextIdx = activePage + 1;
    setBoundaries((b) => [...b.slice(0, nextIdx), nextBoundary]);
    setActivePage(nextIdx);
  }, [transactions, pagination.has_next, activePage]);

  const goNewer = useCallback(() => {
    setActivePage((p) => (p <= 0 ? 0 : p - 1));
  }, []);

  const goToFirst = useCallback(() => {
    setBoundaries([null]);
    setActivePage(0);
  }, []);

  const canGoOlder = pagination.has_next && transactions.length > 0;
  const canGoNewer = activePage > 0;
  const canGoFirst = activePage > 0;

  return {
    transactions,
    pagination,
    loading,
    error: visibleError,
    isInitialLoad,
    activePage,
    canGoOlder,
    canGoNewer,
    canGoFirst,
    goOlder,
    goNewer,
    goToFirst,
    refetch: () => loadPage(continuation),
  };
}

export default useTransactions;
