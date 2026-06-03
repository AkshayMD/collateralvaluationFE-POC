/**
 * Date Utility Functions
 * All dates are formatted in IST (Asia/Kolkata) timezone
 */

const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Normalize API / DB values to a Date for IST display.
 * - ISO strings and common SQL strings (via `new Date`)
 * - Calendar-only `YYYY-MM-DD` (pinned to noon UTC so civil date matches IST day)
 * - Unix epoch **seconds** (number, or 10-digit string) vs **milliseconds** (>=11-digit integer part)
 * - Firestore-style `{ seconds, nanoseconds }`
 */
export function parseApiInstant(value: unknown): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  if (typeof value === 'object' && value !== null && 'seconds' in (value as Record<string, unknown>)) {
    const s = (value as { seconds?: unknown }).seconds;
    if (typeof s === 'number' && Number.isFinite(s)) {
      const d = new Date(Math.trunc(s) * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const ti = Math.trunc(value);
    const abs = Math.abs(ti);
    const digitCount = abs === 0 ? 1 : Math.floor(Math.log10(abs)) + 1;
    // <=10 digits: treat as seconds (ms since 2001 are typically 13 digits)
    const ms = digitCount <= 10 ? ti * 1000 : ti;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  if (typeof value === 'string') {
    const t = value.trim();
    if (!t) return null;
    if (/^\d{10}$/.test(t)) {
      const d = new Date(Number(t) * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (/^\d{13}$/.test(t)) {
      const d = new Date(Number(t));
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) {
      const d = new Date(`${t}T12:00:00.000Z`);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const normalized = t.includes(' ') && !t.includes('T') ? t.replace(' ', 'T') : t;
    const d = new Date(normalized);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  return null;
}

/**
 * Format a date to IST locale date string (DD/MM/YYYY)
 * @param {Date|string|number} date - Date object, ISO string, epoch seconds/ms, or Firestore-like object
 * @returns {string} Formatted date string
 */
export function formatDateIST(date: unknown) {
  if (date == null || date === '') return 'N/A';

  const dateObj = parseApiInstant(date);
  if (!dateObj) return 'N/A';

  return dateObj.toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

type DateTimeFormatOpts = {
  hour12?: boolean;
  showSeconds?: boolean;
  showTime?: boolean;
};

/**
 * Format a date and time to IST locale string
 * @param {Date|string|number} date - Date object, ISO string, epoch seconds/ms, or Firestore-like object
 * @param options - Formatting options (hour12, showSeconds, etc.)
 * @returns {string} Formatted date-time string
 */
export function formatDateTimeIST(date: unknown, options: DateTimeFormatOpts = {}) {
  if (date == null || date === '') return 'N/A';

  const dateObj = parseApiInstant(date);
  if (!dateObj) return 'N/A';

  const { hour12 = true, showSeconds = false, showTime = true } = options;

  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  };

  if (showTime) {
    formatOptions.hour = '2-digit';
    formatOptions.minute = '2-digit';
    if (showSeconds) {
      formatOptions.second = '2-digit';
    }
    formatOptions.hour12 = hour12;
  }

  return dateObj.toLocaleString('en-IN', formatOptions);
}

/**
 * Format a timestamp to IST with date and time (DD/MM/YYYY, HH:MM AM/PM)
 * @param {Date|string|number} date - Date object, ISO string, epoch seconds/ms, or Firestore-like object
 * @returns {string} Formatted timestamp string
 */
export function formatTimestampIST(date: unknown) {
  return formatDateTimeIST(date, { hour12: true, showSeconds: false });
}

/**
 * Format a timestamp to IST with date, time and seconds (DD/MM/YYYY, HH:MM:SS AM/PM)
 * @param {Date|string|number} date - Date object, ISO string, epoch seconds/ms, or Firestore-like object
 * @returns {string} Formatted timestamp string with seconds
 */
export function formatTimestampWithSecondsIST(date: unknown) {
  return formatDateTimeIST(date, { hour12: true, showSeconds: true });
}
