function pad2(value) {
  return String(value).padStart(2, '0');
}

/**
 * Parse a chain timestamp into a Date. Unix values are seconds unless they
 * already look like milliseconds. ISO strings keep their original zone.
 *
 * @param {unknown} value
 * @returns {Date | null}
 */
export function parseTimestamp(value) {
  if (value == null || value === '' || value === 'N/A') return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    const ms = value > 1e12 ? value : value * 1000;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === 'N/A') return null;
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return parseTimestamp(Number(trimmed));
    }
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

/**
 * Format an item timestamp in the viewer's local timezone.
 * Conversion happens here so stored item values stay unchanged.
 *
 * @param {unknown} value Unix seconds, Unix milliseconds, ISO string, or Date
 * @param {string} [fallback='N/A']
 * @returns {string}
 */
export function formatLocalDateTime(value, fallback = 'N/A') {
  const date = parseTimestamp(value);
  if (!date) return fallback;
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}
