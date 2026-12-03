/** Redraw's streak weeks run Monday 00:00 to Sunday 24:00 in this time zone. */
export const STREAK_TIME_ZONE = "America/New_York";

const DAY = 86_400_000;
// 1970-01-05 was a Monday, four days after the Unix epoch: it starts week 0.
const FIRST_MONDAY = 4;

const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: STREAK_TIME_ZONE, year: "numeric", month: "numeric", day: "numeric",
});

/** The Eastern Time calendar date as a day number. Day 0 is 1970-01-01, and day n + 1 is the next local date. */
export function easternDay({ instant }: { instant: Date | number | string }): number {
  const parts = Object.fromEntries(calendar.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]));
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / DAY;
}

/**
 * The number of the Eastern Time week containing `instant`. Week 0 began on Monday
 * 1970-01-05 at midnight Eastern Time, and week n + 1 immediately follows week n.
 * Weeks follow the local calendar date, so they stay aligned across daylight saving changes.
 */
export function easternWeek({ instant }: { instant: Date | number | string }): number {
  return Math.floor((easternDay({ instant }) - FIRST_MONDAY) / 7);
}

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: STREAK_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function atLocalMidnight(instant: number, day: number): boolean {
  if (easternDay({ instant }) !== day) return false;
  const parts = Object.fromEntries(clock.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]));
  return (parts.hour === "00" || parts.hour === "24") && parts.minute === "00";
}

/** Midnight at the start of an Eastern Time calendar day, as a UTC instant. Day 0 is 1970-01-01. */
function easternMidnight(day: number): number {
  const utc = day * DAY;
  for (const hours of [5, 4]) {
    const candidate = utc + hours * 3_600_000;
    if (atLocalMidnight(candidate, day)) return candidate;
  }
  return utc + 5 * 3_600_000;
}

/**
 * When the Eastern Time week containing `instant` ends: the following Monday at 00:00.
 * An instant that is already that Monday belongs to the new week, so its deadline is a week later.
 */
export function easternWeekDeadline({ instant }: { instant: Date | number | string }): number {
  const week = easternWeek({ instant });
  return easternMidnight(FIRST_MONDAY + (week + 1) * 7);
}
