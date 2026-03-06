import { createAsyncThunk } from '@reduxjs/toolkit';
import { School, SchoolFormData } from '../types/schoolTypes';

/* ── FETCH ──────────────────────────────────────────────────────────────── */
export const fetchSchool = createAsyncThunk<School[]>(
  'school/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const result = await window.api.getSchool();
      if (!result.success)
        return rejectWithValue(result.error || 'Failed to fetch schools');
      return result.data as School[];
    } catch (err: any) {
      return rejectWithValue(err.message || 'Fetch schools failed');
    }
  },
);

/* ── CREATE ─────────────────────────────────────────────────────────────── */
export const createSchool = createAsyncThunk<School, SchoolFormData>(
  'school/create',
  async (data, { rejectWithValue }) => {
    try {
      const result = await window.api.createSchool(data);
      if (!result.success)
        return rejectWithValue(result.error || 'Create school failed');
      return result.data as School;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Create school failed');
    }
  },
);

/* ── UPDATE ─────────────────────────────────────────────────────────────── */
export const updateSchool = createAsyncThunk<
  School,
  { id: number } & SchoolFormData
>('school/update', async ({ id, ...data }, { rejectWithValue }) => {
  try {
    const result = await window.api.updateSchool(id, data);
    if (!result.success)
      return rejectWithValue(result.error || 'Update school failed');
    return result.data as School;
  } catch (err: any) {
    return rejectWithValue(err.message || 'Update school failed');
  }
});

/* ── DELETE ─────────────────────────────────────────────────────────────── */
export const deleteSchool = createAsyncThunk<boolean, number>(
  'school/delete',
  async (id, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteSchool(id);
      if (!result.success)
        return rejectWithValue(result.error || 'Delete school failed');
      return true;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Delete school failed');
    }
  },
);
