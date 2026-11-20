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

export const weekOf = (date: string): 'A' | 'B' => (isoWeek(date) % 2 === 1 ? 'A' : 'B');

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
