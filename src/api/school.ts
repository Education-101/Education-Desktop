import { createAsyncThunk } from '@reduxjs/toolkit';
import { School, SchoolFormData } from '../types/schoolTypes';
import { errorMessage } from '../utils/errors';
import { t } from '../i18n';

/* ── FETCH ──────────────────────────────────────────────────────────────── */
export const fetchSchool = createAsyncThunk<School[]>(
  'school/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const result = await window.api.getSchool();
      if (!result.success)
        return rejectWithValue(result.error || t('Failed to fetch schools'));
      return result.data as School[];
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Fetch schools failed'));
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
        return rejectWithValue(result.error || t('Create school failed'));
      return result.data as School;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Create school failed'));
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
      return rejectWithValue(result.error || t('Update school failed'));
    return result.data as School;
  } catch (err) {
    return rejectWithValue(errorMessage(err, 'Update school failed'));
  }
});

/* ── DELETE ─────────────────────────────────────────────────────────────── */
export const deleteSchool = createAsyncThunk<boolean, number>(
  'school/delete',
  async (id, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteSchool(id);
      if (!result.success)
        return rejectWithValue(result.error || t('Delete school failed'));
      return true;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Delete school failed'));
    }
  },
);
