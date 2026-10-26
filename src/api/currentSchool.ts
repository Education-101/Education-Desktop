import type { RootState } from '../redux/store';

/** The school every list/create call is scoped to (chosen in the header). */
export const getCurrentSchoolId = (getState: () => unknown): number => {
  const id = (getState() as RootState).school.currentSchoolId;
  if (!id) throw new Error('Select a school first');
  return id;
};
