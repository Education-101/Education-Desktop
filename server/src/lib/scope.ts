import { conflict, notFound } from './errors';

/**
 * Throws unless all records exist and belong to the same school.
 * Returns that school's id.
 */
export const assertSameSchool = (
  records: Record<string, { schoolId: number } | null>,
): number => {
  let schoolId: number | null = null;
  for (const [label, record] of Object.entries(records)) {
    if (!record) throw notFound(label);
    if (schoolId === null) schoolId = record.schoolId;
    else if (record.schoolId !== schoolId) {
      throw conflict(`${label} belongs to a different school`);
    }
  }
  return schoolId as number;
};
