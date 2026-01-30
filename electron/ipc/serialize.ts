export const serialize = (data: any) => ({
  ...data,
  createdAt: data.createdAt?.toISOString(),
  updatedAt: data.updatedAt?.toISOString(),
});
