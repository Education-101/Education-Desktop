import { createAsyncThunk } from '@reduxjs/toolkit';
import { getCurrentSchoolId } from './currentSchool';
import {
  TeacherFormData,
  GetTeachersResult,
  Teacher,
} from '../types/teacherType';
import { FetchArgs } from '../types/types';
import { errorMessage } from '../utils/errors';
import { t } from '../i18n';


export const fetchTeachers = createAsyncThunk(
  'teachers/fetchTeachers',
  async ({ page, pageSize, search }: FetchArgs, { getState, rejectWithValue }) => {
    try {
      const result: GetTeachersResult = await window.api.getAllTeachers({
        schoolId: getCurrentSchoolId(getState),
        page,
        pageSize,
        search,
      });

      if (!result.success) {
        return rejectWithValue(result.error || t('Failed to fetch teachers'));
      }

      return result;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Fetch teachers failed'));
    }
  },
);

export const createTeacher = createAsyncThunk(
  'teachers/createTeacher',
  async (data: TeacherFormData, { getState, rejectWithValue }) => {
    try {
      const result = await window.api.createTeacher({
        ...data,
        schoolId: getCurrentSchoolId(getState),
      });
      if (!result.success) {
        return rejectWithValue(result.error || t('Create teacher failed'));
      }
      return result.data as Teacher;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Create teacher failed'));
    }
  },
);

export const updateTeacher = createAsyncThunk(
  'teachers/updateTeacher',
  async (
    { id, ...data }: { id: number } & TeacherFormData,
    { rejectWithValue },
  ) => {
    try {
      const result = await window.api.updateTeacher({ id, ...data });
      if (!result.success) {
        return rejectWithValue(result.error || t('Update teacher failed'));
      }
      return result.data as Teacher;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Update teacher failed'));
    }
  },
);

export const deleteTeacher = createAsyncThunk(
  'teachers/deleteTeacher',
  async (id: number, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteTeacher(id);
      if (!result.success) {
        return rejectWithValue(result.error || t('Delete teacher failed'));
      }
      return id;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Delete teacher failed'));
    }
  },
);
