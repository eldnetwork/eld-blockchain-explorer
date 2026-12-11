import { useEffect, useRef } from 'react';
import { indexerGet, isAbortError } from '../api';
import { applyRetainedHeightPage } from '../utils/historyFloor';
import useAsyncResource from './useAsyncResource';
import useHistoryFloor from './useHistoryFloor';
import useLatestHeight from './useLatestHeight';

const DEFAULT_PAGE_SIZE = 20;

function postCommittedHeight(item) {
  return item?.meta?.committed_height ?? item?.committed_height;
}

/**
 * Pinboard posts page, clamped to the shared summary history floor.
 *
 * @param {number} page
 * @param {number} pageSize
 * @param {string} order
 * @param {{ onHistoryFloorChange?: (floor: number) => void }} [options]
 */
function usePinboardPosts(
  page = 0,
  pageSize = DEFAULT_PAGE_SIZE,
  order = 'desc',
  { onHistoryFloorChange } = {},
) {
  const latestHeight = useLatestHeight();
  const { historyFloor, ready: floorReady } = useHistoryFloor();
  const prevFloorRef = useRef(/** @type {number | null} */ (null));
  const onFloorChangeRef = useRef(onHistoryFloorChange);
  onFloorChangeRef.current = onHistoryFloorChange;

  useEffect(() => {
    if (!floorReady) return;
    if (prevFloorRef.current == null) {
      prevFloorRef.current = historyFloor;
      return;
    }
    if (prevFloorRef.current !== historyFloor) {
      prevFloorRef.current = historyFloor;
      onFloorChangeRef.current?.(historyFloor);
    }
  }, [floorReady, historyFloor]);

  const { data, loading, error, isInitialLoad } = useAsyncResource({
    enabled: floorReady,
    fetcher: async (signal) => {
      try {
        const params = new URLSearchParams({
          order,
          page: String(page),
          page_size: String(pageSize),
        });
        const result = await indexerGet(`/v1/pinboard/posts?${params.toString()}`, { signal });
        const nextItems = Array.isArray(result?.items) ? result.items : [];
        const nextPagination = result?.pagination || {};
        const { rows, hasOlder } = applyRetainedHeightPage(
          nextItems,
          Boolean(nextPagination.has_more),
          postCommittedHeight,
          historyFloor,
        );
        return {
          items: rows,
          hasMore: hasOlder,
          page: typeof nextPagination.page === 'number' ? nextPagination.page : page,
          pageSize:
            typeof nextPagination.page_size === 'number' ? nextPagination.page_size : pageSize,
          nextCursor: nextPagination.next_cursor ?? null,
        };
      } catch (err) {
        if (isAbortError(err)) throw err;
        throw new Error(`Failed to fetch pinboard posts: ${err.message}`);
      }
    },
    deps: [order, page, pageSize, historyFloor],
    refreshKey: page === 0 ? latestHeight : undefined,
    initialData: {
      items: [],
      hasMore: false,
      page,
      pageSize,
      nextCursor: null,
    },
    resetDataOnError: true,
  });

  return {
    items: data?.items ?? [],
    hasMore: data?.hasMore ?? false,
    loading: !floorReady || loading,
    error,
    isInitialLoad: !floorReady || isInitialLoad,
    page: data?.page ?? page,
    pageSize: data?.pageSize ?? pageSize,
    nextCursor: data?.nextCursor ?? null,
    historyFloor,
  };
}

export default usePinboardPosts;
