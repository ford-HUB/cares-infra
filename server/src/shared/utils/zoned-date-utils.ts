/**
 * Calendar math on the organizer's wall clock instead of the host's: Railway runs
 * in UTC, so `getMonth()` / `new Date(y, m, 1)` would split Manila days at 08:00.
 */
export const ORGANIZER_TIME_ZONE = process.env.TZ || 'Asia/Manila';

interface WallClock {
  year: number;
  /** 0-based, like `Date#getMonth`. */
  month: number;
  day: number;
}

/** Year/month/day of `at` on the wall clock of `timeZone`. */
export function zonedWallClock(
  at: Date,
  timeZone: string = ORGANIZER_TIME_ZONE,
): WallClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return { year: part('year'), month: part('month') - 1, day: part('day') };
}

/** Offset of `timeZone` from UTC at `at`, in ms (+8h for Manila). */
export function zoneOffsetMs(
  at: Date,
  timeZone: string = ORGANIZER_TIME_ZONE,
): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(at);
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  const wallAsUtc = Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second'),
  );
  return wallAsUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** The instant the given wall-clock midnight occurs in `timeZone`; month/day may overflow. */
export function zonedMidnight(
  year: number,
  month: number,
  day: number,
  timeZone: string = ORGANIZER_TIME_ZONE,
): Date {
  const wallAsUtc = Date.UTC(year, month, day);
  // Offset read at the target day, so a DST zone resolves its own side of the change.
  return new Date(wallAsUtc - zoneOffsetMs(new Date(wallAsUtc), timeZone));
}

/** Midnight after `now` on the organizer's clock. */
export function startOfNextZonedDay(
  now: Date,
  timeZone: string = ORGANIZER_TIME_ZONE,
): Date {
  const { year, month, day } = zonedWallClock(now, timeZone);
  return zonedMidnight(year, month, day + 1, timeZone);
}

/** Midnight on the 1st, `offset` months from `date`'s month, on the organizer's clock. */
export function startOfZonedMonth(
  date: Date,
  offset = 0,
  timeZone: string = ORGANIZER_TIME_ZONE,
): Date {
  const { year, month } = zonedWallClock(date, timeZone);
  return zonedMidnight(year, month + offset, 1, timeZone);
}
