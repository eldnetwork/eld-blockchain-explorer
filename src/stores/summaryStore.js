import { fetchRpcSummary } from '../api';
import { startJitteredPoll } from '../utils/pollSchedule';

const SUMMARY_POLL_MS = 8000;

/**
 * @typedef {{
 *   summary: Record<string, unknown> | null,
 *   error: string | null,
 *   ready: boolean,
 * }} ChainSummarySnapshot
 */

/** @type {ChainSummarySnapshot} */
let snapshot = {
  summary: null,
  error: null,
  ready: false,
};

let subscriberCount = 0;
const listeners = new Set();
/** @type {null | (() => void)} */
let cancelPoll = null;
/** @type {null | (() => void)} */
let cancelVisibility = null;
/** @type {null | Promise<void>} */
let inflight = null;

function emit() {
  listeners.forEach((listener) => listener());
}

function setSnapshot(next) {
  snapshot = next;
  emit();
}

async function tick() {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return;
  }
  if (inflight) {
    return inflight;
  }

  inflight = (async () => {
    try {
      const summary = await fetchRpcSummary();
      setSnapshot({
        summary,
        error: null,
        ready: true,
      });
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : String(err);
      setSnapshot({
        summary: snapshot.summary,
        error: message,
        ready: true,
      });
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

function start() {
  if (cancelPoll) return;
  void tick();
  cancelPoll = startJitteredPoll({
    intervalMs: SUMMARY_POLL_MS,
    isCancelled: () => subscriberCount === 0,
    isPaused: () => typeof document !== 'undefined' && document.visibilityState !== 'visible',
    onTick: tick,
  });
  if (typeof document !== 'undefined') {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    cancelVisibility = () => document.removeEventListener('visibilitychange', onVisibility);
  }
}

function stop() {
  cancelPoll?.();
  cancelPoll = null;
  cancelVisibility?.();
  cancelVisibility = null;
}

/**
 * @param {() => void} onStoreChange
 * @returns {() => void}
 */
export function subscribeChainSummary(onStoreChange) {
  listeners.add(onStoreChange);
  subscriberCount += 1;
  if (subscriberCount === 1) start();
  return () => {
    listeners.delete(onStoreChange);
    subscriberCount -= 1;
    if (subscriberCount === 0) stop();
  };
}

/** @returns {ChainSummarySnapshot} */
export function getChainSummarySnapshot() {
  return snapshot;
}

/** @returns {ChainSummarySnapshot} */
export function getChainSummaryServerSnapshot() {
  return {
    summary: null,
    error: null,
    ready: false,
  };
}

/** @internal vitest isolation */
export function __resetSummaryStoreForTests() {
  snapshot = {
    summary: null,
    error: null,
    ready: false,
  };
  subscriberCount = 0;
  listeners.clear();
  inflight = null;
  stop();
}
