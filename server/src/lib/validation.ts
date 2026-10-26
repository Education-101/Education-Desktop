import { z } from 'zod';

export const Id = z.coerce.number().int().positive();

export const idParams = <K extends string>(...keys: K[]) =>
  z.object(Object.fromEntries(keys.map((k) => [k, Id])) as Record<K, typeof Id>);

export const SchoolParams = idParams('schoolId');

export const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  // the assign-subjects page asks for "everything" with a large page size
  pageSize: z.coerce.number().int().min(1).max(10000).default(10),
  search: z.string().trim().default(''),
});

/** Optional text field: '' and null are stored as null. */
export const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null));

export const paginate = (page: number, pageSize: number, totalItems: number) => ({
  totalItems,
  totalPages: Math.ceil(totalItems / pageSize),
  currentPage: page,
  pageSize,
});
