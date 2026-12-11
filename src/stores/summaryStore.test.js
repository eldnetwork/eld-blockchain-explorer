import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  __resetSummaryStoreForTests,
  getChainSummarySnapshot,
  subscribeChainSummary,
} from './summaryStore';

vi.mock('../api', () => ({
  fetchRpcSummary: vi.fn(),
}));

import { fetchRpcSummary } from '../api';

describe('summaryStore', () => {
  afterEach(() => {
    __resetSummaryStoreForTests();
    vi.restoreAllMocks();
  });

  test('one poll result is shared by every subscriber', async () => {
    fetchRpcSummary.mockResolvedValue({ end_height: '100' });

    const seenA = [];
    const seenB = [];
    const unsubA = subscribeChainSummary(() => {
      seenA.push(getChainSummarySnapshot());
    });
    const unsubB = subscribeChainSummary(() => {
      seenB.push(getChainSummarySnapshot());
    });

    await vi.waitFor(() => {
      expect(getChainSummarySnapshot().ready).toBe(true);
    });

    expect(fetchRpcSummary).toHaveBeenCalledTimes(1);
    expect(getChainSummarySnapshot().summary).toEqual({ end_height: '100' });
    expect(seenA.at(-1)).toBe(seenB.at(-1));
    expect(seenA.at(-1).summary.end_height).toBe('100');

    unsubA();
    unsubB();
  });
});
