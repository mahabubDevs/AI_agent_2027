export const PLATFORM_TZ = 'Asia/Dhaka';
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** Calendar day (YYYY-MM-DD) in a time zone. */
export const dayKey = (date = new Date(), timeZone = PLATFORM_TZ): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

export const daysAgo = (n: number, timeZone = PLATFORM_TZ) => dayKey(new Date(Date.now() - n * DAY), timeZone);
