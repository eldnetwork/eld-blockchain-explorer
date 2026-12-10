import { useState, useEffect, useCallback, useRef } from 'react';
import { indexerGet, isAbortError } from '../api';
import useLatestHeight from './useLatestHeight';
import useOnHeightChange from './useOnHeightChange';
import usePageVisible from './usePageVisible';

const DEFAULT_PAGE_SIZE = 20;

/** @typedef {number | null} AfterEpochContinuation */

function epochsQueryParams(limit, afterEpoch, order) {
  const params = new URLSearchParams({
    limit: String(limit),
    order,
  });
  if (afterEpoch != null) {
    params.set('after_epoch', String(afterEpoch));
  }
  return params;
}

async function fetchEpochsPage(limit, afterEpoch, order = 'desc', { signal } = {}) {
  const params = epochsQueryParams(limit, afterEpoch, order);
  const data = await indexerGet(`/epochs?${params}`, { signal });

  if (!data.epochs || !Array.isArray(data.epochs)) {
    throw new Error('Invalid response format');
  }
  if (!data.pagination) {
    throw new Error('Missing pagination in response');
  }

  const sorted = [...data.epochs].sort((a, b) => {
    const ea = a.epoch ?? 0;
    const eb = b.epoch ?? 0;
    return order === 'asc' ? ea - eb : eb - ea;
  });

  return {
    epochs: sorted,
    pagination: data.pagination,
  };
}

/**
 * Cursor-paginated GET /epochs (newest first by default).
 * Pages move with `has_next` only. There is no jump to the oldest page.
 *
 * @param {number} pageSize
 * @param {'desc' | 'asc'} order
 */
function afterEpochKey(afterEpoch) {
  return afterEpoch == null ? 'root' : String(afterEpoch);
}

function useEpochs(pageSize = DEFAULT_PAGE_SIZE, order = 'desc') {
  const latestHeight = useLatestHeight();
  const pageVisible = usePageVisible();
  const [epochs, setEpochs] = useState([]);
  const [pagination, setPagination] = useState({
    limit: pageSize,
    has_next: false,
    /** @type {number | null} */
    total: null,
  });
  /** `boundaries[i]` — `after_epoch` for slice `i` (`boundaries[0]` is always null). */
  const [boundaries, setBoundaries] = useState(/** @type {AfterEpochContinuation[]} */ ([null]));
  const [activePage, setActivePage] = useState(0);
  const [resolvedKey, setResolvedKey] = useState(null);
  const [error, setError] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const pageSizeRef = useRef(pageSize);
  pageSizeRef.current = pageSize;
  const orderRef = useRef(order);
  orderRef.current = order;

  const loadPage = useCallback(async (afterEpoch, isRefresh = false, signal) => {
    try {
      const lim = pageSizeRef.current;
      const ord = orderRef.current;
      const { epochs: rows, pagination: pag } = await fetchEpochsPage(lim, afterEpoch, ord, {
        signal,
      });
      if (signal?.aborted) return;
      setEpochs(rows);
      setPagination({
        limit: pag.limit ?? lim,
        has_next: Boolean(pag.has_next),
        total: pag.total == null ? null : Number(pag.total),
      });
      setError(null);
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setError(err instanceof Error ? err.message : String(err));
      setEpochs([]);
    } finally {
      if (!isRefresh && !signal?.aborted) {
        setIsInitialLoad(false);
        setResolvedKey(afterEpochKey(afterEpoch));
      }
    }
  }, []);

  const afterEpoch = boundaries[activePage] ?? null;
  const requestKey = afterEpochKey(afterEpoch);
  const loading = resolvedKey !== requestKey;
  const visibleError = resolvedKey === requestKey ? error : null;

  useEffect(() => {
    const ac = new AbortController();
    loadPage(afterEpoch, false, ac.signal);
    return () => ac.abort();
  }, [activePage, afterEpoch, loadPage]);

  useOnHeightChange(latestHeight, pageVisible && activePage === 0, () => {
    const ac = new AbortController();
    loadPage(afterEpoch, true, ac.signal);
    return () => ac.abort();
  });

  const goOlder = useCallback(() => {
    if (!epochs.length || !pagination.has_next) return;
    const last = epochs[epochs.length - 1];
    const nextBoundary = last.epoch;
    const nextIdx = activePage + 1;
    setBoundaries((b) => [...b.slice(0, nextIdx), nextBoundary]);
    setActivePage(nextIdx);
  }, [epochs, pagination.has_next, activePage]);

  const goNewer = useCallback(() => {
    setActivePage((p) => (p <= 0 ? 0 : p - 1));
  }, []);

  const goToFirst = useCallback(() => {
    setBoundaries([null]);
    setActivePage(0);
  }, []);

  const canGoOlder = pagination.has_next && epochs.length > 0;
  const canGoNewer = activePage > 0;
  const canGoFirst = activePage > 0;

  return {
    epochs,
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
    refetch: () => loadPage(afterEpoch),
  };
}

export default useEpochs;
