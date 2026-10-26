// Recursively converts Dates to ISO strings so results survive IPC / Redux.
export const serialize = (obj: unknown): unknown => {
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(serialize);
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, serialize(v)]),
    );
  }
  return obj;
};
