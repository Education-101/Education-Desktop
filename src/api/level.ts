import { createAsyncThunk } from '@reduxjs/toolkit';
import { FetchArgs } from '../types/types';
import { GetLevelResult, Level, LevelFormData } from '../types/levelTypes';

export const fetchLevels = createAsyncThunk(
  'levels/fetchLevels',
  async ({ page, pageSize, search }: FetchArgs, { rejectWithValue }) => {
    try {
      const result: GetLevelResult = await window.api.getAllLevels({
        page,
        pageSize,
        search,
      });

      if (!result.success) {
        return rejectWithValue(result.error || 'Failed to fetch Levels');
      }

      return result;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Fetch Levels failed');
    }
  },
);

export const createLevel = createAsyncThunk(
  'levels/createLevel',
  async (data: LevelFormData, { rejectWithValue }) => {
    try {
      console.log(data);
      const result = await window.api.createLevel(data);
      if (!result.success) {
        return rejectWithValue(result.error || 'Create Level failed');
      }
      console.log('data: ', result.data);
      return result.data as Level;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Create Level failed');
    }
  },
);

export const updateLevel = createAsyncThunk(
  'levels/updateLevel',
  async (
    { id, ...data }: { id: number } & LevelFormData,
    { rejectWithValue },
  ) => {
    try {
      const result = await window.api.updateLevel({ id, ...data });
      if (!result.success) {
        return rejectWithValue(result.error || 'Update Level failed');
      }
      return result.data as Level;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Update Level failed');
    }
  },
);

export const deleteLevel = createAsyncThunk(
  'levels/deleteLevel',
  async (id: number, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteLevel(id);
      if (!result.success) {
        return rejectWithValue(result.error || 'Delete Level failed');
      }
      return id;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Delete Level failed');
    }
  },
);

