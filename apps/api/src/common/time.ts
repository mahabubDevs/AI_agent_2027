export const PLATFORM_TZ = 'Asia/Dhaka';
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** Calendar day (YYYY-MM-DD) in a time zone. */
export const dayKey = (date = new Date(), timeZone = PLATFORM_TZ): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

export const daysAgo = (n: number, timeZone = PLATFORM_TZ) => dayKey(new Date(Date.now() - n * DAY), timeZone);

/** The last moment of a calendar day (YYYY-MM-DD) in a time zone. */
export function endOfDay(day: string, timeZone = PLATFORM_TZ): Date {
  const utc = Date.parse(`${day}T23:59:59.999Z`);
  const wall = Date.parse(`${new Date(utc).toLocaleString('sv-SE', { timeZone }).replace(' ', 'T')}.999Z`);
  return new Date(utc - (wall - utc));
}
