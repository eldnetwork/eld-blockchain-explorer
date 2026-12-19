import { formatLocalDateTime, parseTimestamp } from './formatDateTime';

function localStamp(date) {
  const pad2 = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

describe('formatLocalDateTime', () => {
  const iso = '2026-12-19T10:03:57.158057667Z';
  const unixSeconds = 1797674637;

  test('formats an ISO timestamp in local time', () => {
    const date = new Date(iso);
    expect(formatLocalDateTime(iso)).toBe(localStamp(date));
  });

  test('formats unix seconds from the item timestamp', () => {
    const date = new Date(unixSeconds * 1000);
    expect(formatLocalDateTime(unixSeconds)).toBe(localStamp(date));
    expect(formatLocalDateTime(String(unixSeconds))).toBe(localStamp(date));
  });

  test('treats large unix values as milliseconds', () => {
    const ms = unixSeconds * 1000;
    expect(formatLocalDateTime(ms)).toBe(localStamp(new Date(ms)));
  });

  test('returns the fallback for missing or invalid values', () => {
    expect(formatLocalDateTime(null)).toBe('N/A');
    expect(formatLocalDateTime(undefined, '')).toBe('');
    expect(formatLocalDateTime('N/A')).toBe('N/A');
    expect(formatLocalDateTime(0)).toBe('N/A');
    expect(formatLocalDateTime('not-a-date')).toBe('N/A');
  });
});

describe('parseTimestamp', () => {
  test('keeps the original instant from ISO and unix seconds', () => {
    const fromIso = parseTimestamp('2026-12-19T10:03:57Z');
    const fromUnix = parseTimestamp(1797674637);
    expect(fromIso?.toISOString()).toBe('2026-12-19T10:03:57.000Z');
    expect(fromUnix?.getTime()).toBe(fromIso?.getTime());
  });
});
