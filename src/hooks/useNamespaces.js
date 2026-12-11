import { useState, useEffect, useCallback, useRef } from 'react';
import { indexerGet, isAbortError } from '../api';
import { applyRetainedHeightPage } from '../utils/historyFloor';
import useHistoryFloor from './useHistoryFloor';
import useLatestHeight from './useLatestHeight';
import useOnHeightChange from './useOnHeightChange';
import usePageVisible from './usePageVisible';

const DEFAULT_PAGE_SIZE = 20;

/** @typedef {{ after_registered_height: number, after_namespace_slug: string } | null} Continuation */

function namespacesQueryParams(limit, continuation) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (continuation != null) {
    params.set('after_registered_height', String(continuation.after_registered_height));
    params.set('after_namespace_slug', continuation.after_namespace_slug);
  }
  return params;
}

async function fetchNamespacesPage(limit, continuation, { signal } = {}) {
  const params = namespacesQueryParams(limit, continuation);
  const data = await indexerGet(`/v1/namespaces?${params}`, { signal });

  if (!data.namespaces || !Array.isArray(data.namespaces)) {
    throw new Error('Invalid response format');
  }
  if (!data.pagination) {
    throw new Error('Missing pagination in response');
  }

  return {
    namespaces: data.namespaces,
    pagination: data.pagination,
  };
}

/**
 * Paginated GET /v1/namespaces: newest registrations first.
 * Keeps rows whose `registered_height` is at/above the summary history floor.
 *
 * @param {number} pageSize
 */
function continuationKey(continuation) {
  if (continuation == null) return 'root';
  return `${continuation.after_registered_height}:${continuation.after_namespace_slug}`;
}

function useNamespaces(pageSize = DEFAULT_PAGE_SIZE) {
  const latestHeight = useLatestHeight();
  const pageVisible = usePageVisible();
  const { historyFloor, ready: floorReady } = useHistoryFloor();
  const [namespaces, setNamespaces] = useState([]);
  const [pagination, setPagination] = useState({
    limit: pageSize,
    has_next: false,
    /** @type {number | null} */
    total: null,
  });
  const [boundaries, setBoundaries] = useState(/** @type {Continuation[]} */ ([null]));
  const [activePage, setActivePage] = useState(0);
  const [resolvedKey, setResolvedKey] = useState(null);
  const [error, setError] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const pageSizeRef = useRef(pageSize);
  pageSizeRef.current = pageSize;
  const historyFloorRef = useRef(historyFloor);
  historyFloorRef.current = historyFloor;
  const prevFloorRef = useRef(/** @type {number | null} */ (null));

  const loadPage = useCallback(async (continuation, isRefresh = false, signal) => {
    try {
      const lim = pageSizeRef.current;
      const { namespaces: rows, pagination: pag } = await fetchNamespacesPage(lim, continuation, {
        signal,
      });
      if (signal?.aborted) return;
      const { rows: retained, hasOlder } = applyRetainedHeightPage(
        rows,
        Boolean(pag.has_next),
        (row) => row.registered_height,
        historyFloorRef.current,
      );
      setNamespaces(retained);
      setPagination({
        limit: pag.limit ?? lim,
        has_next: hasOlder,
        total: pag.total == null ? null : Number(pag.total),
      });
      setError(null);
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setError(err instanceof Error ? err.message : String(err));
      setNamespaces([]);
    } finally {
      if (!isRefresh && !signal?.aborted) {
        setIsInitialLoad(false);
        setResolvedKey(continuationKey(continuation));
      }
    }
  }, []);

  useEffect(() => {
    if (!floorReady) return;
    if (prevFloorRef.current == null) {
      prevFloorRef.current = historyFloor;
      return;
    }
    if (prevFloorRef.current !== historyFloor) {
      prevFloorRef.current = historyFloor;
      setBoundaries([null]);
      setActivePage(0);
    }
  }, [floorReady, historyFloor]);

  const continuation = boundaries[activePage] ?? null;
  const requestKey = continuationKey(continuation);
  const loading = !floorReady || resolvedKey !== requestKey;
  const visibleError = floorReady && resolvedKey === requestKey ? error : null;

  useEffect(() => {
    if (!floorReady) return undefined;
    const ac = new AbortController();
    loadPage(continuation, false, ac.signal);
    return () => ac.abort();
  }, [activePage, continuation, loadPage, floorReady, historyFloor]);

  useOnHeightChange(latestHeight, floorReady && pageVisible && activePage === 0, () => {
    const ac = new AbortController();
    loadPage(continuation, true, ac.signal);
    return () => ac.abort();
  });

  const goOlder = useCallback(() => {
    if (!namespaces.length || !pagination.has_next) return;
    const last = namespaces[namespaces.length - 1];
    if (!Number.isFinite(Number(last.registered_height))) return;
    if (Number(last.registered_height) < historyFloorRef.current) return;
    const nextBoundary = {
      after_registered_height: last.registered_height,
      after_namespace_slug: last.namespace_slug,
    };
    const nextIdx = activePage + 1;
    setBoundaries((b) => [...b.slice(0, nextIdx), nextBoundary]);
    setActivePage(nextIdx);
  }, [namespaces, pagination.has_next, activePage]);

  const goNewer = useCallback(() => {
    setActivePage((p) => (p <= 0 ? 0 : p - 1));
  }, []);

  const goToFirst = useCallback(() => {
    setBoundaries([null]);
    setActivePage(0);
  }, []);

  const canGoOlder = pagination.has_next && namespaces.length > 0;
  const canGoNewer = activePage > 0;
  const canGoFirst = activePage > 0;

  return {
    namespaces,
    pagination,
    loading,
    error: visibleError,
    isInitialLoad: !floorReady || isInitialLoad,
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

export default useNamespaces;
