/**
 * Which week of the A/B cycle a date falls in: odd ISO weeks are week A, even
 * ones week B. (Lessons marked A or B alternate in the same periods.)
 */
export const isoWeek = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  const dayNum = d.getUTCDay() || 7; // Monday = 1 … Sunday = 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // the Thursday decides the year
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart) / 86400_000 + 1) / 7);
};

/**
 * Week A or B. With the school's first day (`yearStart`), its first school
 * week is week A and the weeks alternate from there; without it, odd ISO
 * weeks are A.
 */
export const weekOf = (date: string, yearStart?: string | null): 'A' | 'B' => {
  if (!yearStart) return isoWeek(date) % 2 === 1 ? 'A' : 'B';
  const weeks = Math.round((Date.parse(`${mondayOf(date)}T00:00:00Z`) - Date.parse(`${mondayOf(yearStart)}T00:00:00Z`)) / (7 * 86400_000));
  return Math.abs(weeks) % 2 === 0 ? 'A' : 'B';
};

/** Semester 1 or 2 of the school year on a date; null outside the year or when the dates are not set. */
export const semesterOf = (date: string, year: { yearStart: string | null; semester2Start: string | null; yearEnd: string | null }) => {
  if (!year.yearStart || date < year.yearStart || (year.yearEnd && date > year.yearEnd)) return null;
  return year.semester2Start && date >= year.semester2Start ? 2 : 1;
};

/** 0 = Monday … 6 = Sunday */
export const weekdayOf = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Today in the server's time zone, YYYY-MM-DD. */
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The Monday of the date's week, YYYY-MM-DD. */
export const mondayOf = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - weekdayOf(date));
  return d.toISOString().slice(0, 10);
};
