import { differenceInCalendarDays, parseISO } from "date-fns";

/**
 * Given a sorted (desc) list of completion dates (YYYY-MM-DD strings),
 * compute the current streak (consecutive days ending today or yesterday)
 * and the longest streak in the set.
 */
export function computeStreaks(completedDatesDesc: string[]): {
  currentStreak: number;
  longestStreak: number;
} {
  if (completedDatesDesc.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const dates = completedDatesDesc.map((d) => parseISO(d));
  const today = new Date();

  // Current streak: walk back from today/yesterday while consecutive.
  let currentStreak = 0;
  const gapFromToday = differenceInCalendarDays(today, dates[0]);
  if (gapFromToday <= 1) {
    currentStreak = 1;
    for (let i = 0; i < dates.length - 1; i++) {
      const gap = differenceInCalendarDays(dates[i], dates[i + 1]);
      if (gap === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  // Longest streak: scan full history.
  let longestStreak = 1;
  let run = 1;
  for (let i = 0; i < dates.length - 1; i++) {
    const gap = differenceInCalendarDays(dates[i], dates[i + 1]);
    if (gap === 1) {
      run++;
    } else {
      longestStreak = Math.max(longestStreak, run);
      run = 1;
    }
  }
  longestStreak = Math.max(longestStreak, run, currentStreak);

  return { currentStreak, longestStreak };
}
