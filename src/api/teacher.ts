import { createAsyncThunk } from '@reduxjs/toolkit';
import {
  TeacherFormData,
  GetTeachersResult,
  Teacher,
} from '../types/teacherType';
import { FetchArgs } from '../types/types';
import { CreateTeacherAvailability, TeacherAvailability } from '../types/teacherAvailabilityTypes';


export const fetchTeachers = createAsyncThunk(
  'teachers/fetchTeachers',
  async ({ page, pageSize, search }: FetchArgs, { rejectWithValue }) => {
    try {
      const result: GetTeachersResult = await window.api.getAllTeachers({
        page,
        pageSize,
        search,
      });
      if (!result.success) {
        return rejectWithValue(result.error || 'Failed to fetch teachers');
      }

      return result;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Fetch teachers failed');
    }
  },
);

export const createTeacher = createAsyncThunk(
  'teachers/createTeacher',
  async (data: TeacherFormData, { rejectWithValue }) => {
    try {
      const result = await window.api.createTeacher(data);
      if (!result.success) {
        return rejectWithValue(result.error || 'Create teacher failed');
      }
      return result.data as Teacher;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Create teacher failed');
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
        return rejectWithValue(result.error || 'Update teacher failed');
      }
      return result.data as Teacher;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Update teacher failed');
    }
  },
);

export const deleteTeacher = createAsyncThunk(
  'teachers/deleteTeacher',
  async (id: number, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteTeacher(id);
      if (!result.success) {
        return rejectWithValue(result.error || 'Delete teacher failed');
      }
      return id;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Delete teacher failed');
    }
  },
);
export const teacherAvailability = createAsyncThunk(
  'teachers/teacherAvailability',
  async (data: CreateTeacherAvailability, { rejectWithValue }) => {
    try {
      const result = await window.api.addAvailability(data);
      if (!result.success) {
        return rejectWithValue(
          result.error || 'Create teacher Availability failed',
        );
      }
      // result.data might now be an array of created slots
      return result.data as TeacherAvailability[];
    } catch (err: any) {
      console.error(err);
      return rejectWithValue(
        err.message || 'Create teacher Availability failed',
      );
    }
  },
);
