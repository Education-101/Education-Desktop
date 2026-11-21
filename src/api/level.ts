import { createAsyncThunk } from '@reduxjs/toolkit';
import { getCurrentSchoolId } from './currentSchool';
import { FetchArgs } from '../types/types';
import { AssignSubjectsPayload, GetLevelResult, Level, LevelFormData } from '../types/levelTypes';
import { errorMessage } from '../utils/errors';
import { t } from '../i18n';

export const fetchLevels = createAsyncThunk(
  'levels/fetchLevels',
  async ({ page, pageSize, search }: FetchArgs, { getState, rejectWithValue }) => {
    try {
      const result: GetLevelResult = await window.api.getAllLevels({
        schoolId: getCurrentSchoolId(getState),
        page,
        pageSize,
        search,
      });

      if (!result.success) {
        return rejectWithValue(result.error || t('Failed to fetch Levels'));
      }

      return result;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Fetch Levels failed'));
    }
  },
);

export const createLevel = createAsyncThunk(
  'levels/createLevel',
  async (data: LevelFormData, { getState, rejectWithValue }) => {
    try {
      console.log(data);
      const result = await window.api.createLevel({
        ...data,
        schoolId: getCurrentSchoolId(getState),
      });
      if (!result.success) {
        return rejectWithValue(result.error || t('Create Level failed'));
      }
      console.log('data: ', result.data);
      return result.data as Level;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Create Level failed'));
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
        return rejectWithValue(result.error || t('Update Level failed'));
      }
      return result.data as Level;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Update Level failed'));
    }
  },
);

export const deleteLevel = createAsyncThunk(
  'levels/deleteLevel',
  async (id: number, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteLevel(id);
      if (!result.success) {
        return rejectWithValue(result.error || t('Delete Level failed'));
      }
      return id;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Delete Level failed'));
    }
  },
);

export const assignLevelSubjects = createAsyncThunk(
  "levels/assignSubjects",
  async (
    data: AssignSubjectsPayload,
    { rejectWithValue }
  ) => {
    try {
      const result = await window.api.assignSubjectToLevel(data);

      if (!result.success) {
        return rejectWithValue(
          result.error || t("Assign subjects failed")
        );
      }

      return result.data; // array of LevelSubject
    } catch (err) {
      return rejectWithValue(
        errorMessage(err, "Assign subjects failed")
      );
    }
  }
);
