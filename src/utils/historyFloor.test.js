import { describe, expect, test } from 'vitest';
import {
  GENESIS_HEIGHT,
  clampRetainedPage,
  historyFloorFromSummary,
  retainedBlockRange,
  retainedHeightSpan,
  retainedTotalPages,
} from './historyFloor';

describe('historyFloorFromSummary', () => {
  test('uses genesis when summary is missing', () => {
    expect(historyFloorFromSummary(null)).toBe(GENESIS_HEIGHT);
    expect(historyFloorFromSummary(undefined)).toBe(GENESIS_HEIGHT);
    expect(historyFloorFromSummary({})).toBe(GENESIS_HEIGHT);
  });

  test('is end_height + 1', () => {
    expect(historyFloorFromSummary({ end_height: '140' })).toBe(141);
    expect(historyFloorFromSummary({ end_height: 0 })).toBe(1);
    expect(historyFloorFromSummary({ end_height: '1' })).toBe(2);
  });
});

describe('retained block paging', () => {
  test('counts the inclusive span and pages', () => {
    expect(retainedHeightSpan(160, 141)).toBe(20);
    expect(retainedTotalPages(160, 141, 20)).toBe(1);
    expect(retainedTotalPages(180, 141, 20)).toBe(2);
  });

  test('page 1 is the tip; last page stops at the floor', () => {
    expect(retainedBlockRange(1, 180, 141, 20)).toEqual({ minHeight: 161, maxHeight: 180 });
    expect(retainedBlockRange(2, 180, 141, 20)).toEqual({ minHeight: 141, maxHeight: 160 });
  });

  test('never asks below the floor', () => {
    expect(retainedBlockRange(1, 149, 141, 20)).toEqual({ minHeight: 141, maxHeight: 149 });
    expect(retainedBlockRange(2, 149, 141, 20)).toBeNull();
  });

  test('clamps page when the floor moves up', () => {
    expect(clampRetainedPage(8, 149, 1, 20)).toBe(8);
    expect(clampRetainedPage(8, 149, 141, 20)).toBe(1);
    expect(clampRetainedPage(0, 149, 141, 20)).toBe(1);
  });
});
