import { describe, expect, test } from 'vitest';
import {
  GENESIS_HEIGHT,
  applyRetainedHeightPage,
  clampRetainedPage,
  historyFloorFromSummary,
  isHeightInSummary,
  isRetainedHeight,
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

describe('isHeightInSummary', () => {
  test('is false without a usable summary end height', () => {
    expect(isHeightInSummary(1, null)).toBe(false);
    expect(isHeightInSummary(1, {})).toBe(false);
    expect(isHeightInSummary(1, { end_height: '0' })).toBe(false);
  });

  test('covers genesis through end_height inclusive', () => {
    const summary = { end_height: '140' };
    expect(isHeightInSummary(1, summary)).toBe(true);
    expect(isHeightInSummary(140, summary)).toBe(true);
    expect(isHeightInSummary(141, summary)).toBe(false);
    expect(isHeightInSummary(0, summary)).toBe(false);
  });
});

describe('applyRetainedHeightPage', () => {
  const height = (row) => row.h;

  test('keeps rows at or above the floor and stops after a drop', () => {
    expect(isRetainedHeight(141, 141)).toBe(true);
    expect(isRetainedHeight(140, 141)).toBe(false);
    const { rows, hasOlder } = applyRetainedHeightPage(
      [{ h: 150 }, { h: 141 }, { h: 140 }],
      true,
      height,
      141,
    );
    expect(rows.map((r) => r.h)).toEqual([150, 141]);
    expect(hasOlder).toBe(false);
  });

  test('allows older when every row is retained', () => {
    const { rows, hasOlder } = applyRetainedHeightPage([{ h: 160 }, { h: 141 }], true, height, 141);
    expect(rows).toHaveLength(2);
    expect(hasOlder).toBe(true);
  });
});
