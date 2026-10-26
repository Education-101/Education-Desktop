// Helpers for keeping every IPC call inside a single school.

/** Arguments of the paginated `*:getAll` handlers. */
export type ListParams = {
  schoolId?: number;
  page?: number;
  pageSize?: number;
  search?: string;
};

export const requireSchoolId = (schoolId: unknown): number => {
  const id = Number(schoolId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('A valid schoolId is required');
  }
  return id;
};

/**
 * Throws if the given records do not all belong to the same school.
 * Pass the records as fetched (null = not found).
 */
export const assertSameSchool = (
  records: Record<string, { schoolId: number } | null>,
): number => {
  let schoolId: number | null = null;
  for (const [label, record] of Object.entries(records)) {
    if (!record) throw new Error(`${label} not found`);
    if (schoolId === null) schoolId = record.schoolId;
    else if (record.schoolId !== schoolId) {
      throw new Error(`${label} belongs to a different school`);
    }
  }
  return schoolId as number;
};
