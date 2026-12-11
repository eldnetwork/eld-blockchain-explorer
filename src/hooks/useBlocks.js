import { rpcGet } from '../api';
import { cachedFetch } from '../api/queryCache';
import { clampRetainedPage, retainedBlockRange, retainedTotalPages } from '../utils/historyFloor';
import useAsyncResource from './useAsyncResource';
import useHistoryFloor from './useHistoryFloor';
import useLatestHeight from './useLatestHeight';

export const BLOCKS_PER_PAGE = 20;

async function fetchBlocksOnce(minHeight, maxHeight) {
  const data = await rpcGet(`/blockchain?minHeight=${minHeight}&maxHeight=${maxHeight}`);
  if (data?.error) {
    const detail = data.error.data || data.error.message || 'RPC error';
    throw new Error(String(detail));
  }
  if (!data.result?.block_metas) {
    throw new Error('No blocks found');
  }

  const sortedBlocks = [...data.result.block_metas].sort(
    (a, b) => parseInt(b.header.height, 10) - parseInt(a.header.height, 10),
  );
  return { sortedBlocks };
}

/**
 * Newest-first block metas for one page, clamped to retained history
 * (`summary.end_height + 1` via {@link useHistoryFloor}).
 *
 * @param {number} page 1-based page from the UI
 */
function useBlocks(page) {
  const latestHeight = useLatestHeight();
  const { historyFloor, ready: floorReady } = useHistoryFloor();
  const totalPages = retainedTotalPages(latestHeight, historyFloor, BLOCKS_PER_PAGE);
  const effectivePage = clampRetainedPage(page, latestHeight, historyFloor, BLOCKS_PER_PAGE);
  const range = retainedBlockRange(effectivePage, latestHeight, historyFloor, BLOCKS_PER_PAGE);

  const { data, loading, error, isInitialLoad } = useAsyncResource({
    enabled: floorReady && latestHeight > 0 && range != null,
    fetcher: () => {
      const window = retainedBlockRange(effectivePage, latestHeight, historyFloor, BLOCKS_PER_PAGE);
      if (window == null) {
        throw new Error('No retained blocks in this page window');
      }
      return cachedFetch(
        `blocks:${effectivePage}:${latestHeight}:${historyFloor}`,
        () => fetchBlocksOnce(window.minHeight, window.maxHeight),
        { ttlMs: 4000 },
      );
    },
    deps: [effectivePage, historyFloor, latestHeight],
    refreshKey: latestHeight,
    retry: true,
    errorMessage: 'Failed to load blocks',
  });

  // Drop rows below the shared floor if a prior page is still on screen during refetch.
  const blocks = (data?.sortedBlocks ?? []).filter((block) => {
    const height = parseInt(block?.header?.height, 10);
    return Number.isFinite(height) && height >= historyFloor;
  });

  return {
    blocks,
    lastHeight: latestHeight,
    historyFloor,
    totalPages,
    /** Page actually fetched (clamped when the summary floor moves up). */
    effectivePage,
    loading: !floorReady || loading,
    error,
    isInitialLoad: !floorReady || isInitialLoad,
  };
}

export default useBlocks;
