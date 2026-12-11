/** Tendermint block heights start at 1. */
export const GENESIS_HEIGHT = 1;

/**
 * Lowest height the explorer may list after a Tendermint summary prune.
 * Retained history is `summary.end_height + 1` .. tip. No summary → genesis.
 *
 * @param {{ end_height?: string | number } | null | undefined} summary
 * @returns {number}
 */
export function historyFloorFromSummary(summary) {
  const end = Number(summary?.end_height);
  if (!Number.isFinite(end) || end < 0) {
    return GENESIS_HEIGHT;
  }
  return Math.max(GENESIS_HEIGHT, Math.floor(end) + 1);
}

/**
 * Count of heights in `[historyFloor, latestHeight]` inclusive.
 *
 * @param {number} latestHeight
 * @param {number} historyFloor
 * @returns {number}
 */
export function retainedHeightSpan(latestHeight, historyFloor) {
  if (!(latestHeight > 0) || historyFloor > latestHeight) {
    return 0;
  }
  return latestHeight - historyFloor + 1;
}

/**
 * @param {number} latestHeight
 * @param {number} historyFloor
 * @param {number} pageSize
 * @returns {number}
 */
export function retainedTotalPages(latestHeight, historyFloor, pageSize) {
  const span = retainedHeightSpan(latestHeight, historyFloor);
  if (span <= 0 || !(pageSize > 0)) {
    return 0;
  }
  return Math.ceil(span / pageSize);
}

/**
 * Newest-first page window inside retained history.
 * Page 1 is the tip; the last page ends at `historyFloor`.
 *
 * @param {number} page 1-based
 * @param {number} latestHeight
 * @param {number} historyFloor
 * @param {number} pageSize
 * @returns {{ minHeight: number, maxHeight: number } | null}
 */
export function retainedBlockRange(page, latestHeight, historyFloor, pageSize) {
  const totalPages = retainedTotalPages(latestHeight, historyFloor, pageSize);
  if (totalPages === 0 || page < 1 || page > totalPages || !(pageSize > 0)) {
    return null;
  }
  const maxHeight = latestHeight - (page - 1) * pageSize;
  if (maxHeight < historyFloor) {
    return null;
  }
  const minHeight = Math.max(historyFloor, maxHeight - pageSize + 1);
  return { minHeight, maxHeight };
}

/**
 * Keep a 1-based page index inside the retained window when the floor moves up.
 *
 * @param {number} page
 * @param {number} latestHeight
 * @param {number} historyFloor
 * @param {number} pageSize
 * @returns {number}
 */
export function clampRetainedPage(page, latestHeight, historyFloor, pageSize) {
  const totalPages = retainedTotalPages(latestHeight, historyFloor, pageSize);
  if (totalPages <= 0) {
    return 1;
  }
  const n = Number(page);
  if (!Number.isFinite(n) || n < 1) {
    return 1;
  }
  return Math.min(Math.floor(n), totalPages);
}

/**
 * @param {unknown} height
 * @param {number} historyFloor
 * @returns {boolean}
 */
export function isRetainedHeight(height, historyFloor) {
  const h = Number(height);
  return Number.isFinite(h) && h >= historyFloor;
}

/**
 * True when `height` sits in the Tendermint summary window (`1` .. `end_height`).
 * Those blocks (and their txs) are pruned from RPC history.
 *
 * @param {unknown} height
 * @param {{ end_height?: string | number } | null | undefined} summary
 * @returns {boolean}
 */
export function isHeightInSummary(height, summary) {
  const end = Number(summary?.end_height);
  if (!Number.isFinite(end) || end < GENESIS_HEIGHT) {
    return false;
  }
  const h = Number(height);
  return Number.isFinite(h) && h >= GENESIS_HEIGHT && h <= Math.floor(end);
}

/**
 * Newest-first page: keep rows at/above the floor and stop “older” once the page
 * hits pruned history (filtered rows or last height at the floor).
 *
 * @template T
 * @param {T[]} rows
 * @param {boolean} apiHasNext
 * @param {(row: T) => unknown} getHeight
 * @param {number} historyFloor
 * @returns {{ rows: T[], hasOlder: boolean }}
 */
export function applyRetainedHeightPage(rows, apiHasNext, getHeight, historyFloor) {
  const list = Array.isArray(rows) ? rows : [];
  const retained = list.filter((row) => isRetainedHeight(getHeight(row), historyFloor));
  const droppedBelowFloor = retained.length < list.length;
  // Stop once this page already crossed into pruned heights. Rows at the floor
  // height may still have older siblings, so keep trusting `apiHasNext` then.
  const hasOlder = !droppedBelowFloor && retained.length > 0 && Boolean(apiHasNext);
  return { rows: retained, hasOlder };
}
