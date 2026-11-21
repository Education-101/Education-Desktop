/** Dates of the school year, as the server stores them (YYYY-MM-DD). */
export type SchoolYear = { yearStart?: string | null; semester2Start?: string | null; yearEnd?: string | null };

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mondayOf = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.getTime();
};

export const todayYmd = () => ymd(new Date());

/** Week A or B (the school's first week is A), like the server's lib/weeks.ts; null without a start date. */
export const weekOf = (date: string, yearStart?: string | null): 'A' | 'B' | null => {
  if (!yearStart) return null;
  const weeks = Math.round((mondayOf(date) - mondayOf(yearStart)) / (7 * 86400_000));
  return Math.abs(weeks) % 2 === 0 ? 'A' : 'B';
};

/** Where a date falls in the school year. */
export const yearState = (date: string, y: SchoolYear): 'unset' | 'before' | 'after' | 1 | 2 => {
  if (!y.yearStart) return 'unset';
  if (date < y.yearStart) return 'before';
  if (y.yearEnd && date > y.yearEnd) return 'after';
  return y.semester2Start && date >= y.semester2Start ? 2 : 1;
};
