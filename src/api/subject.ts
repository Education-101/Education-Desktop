import { createAsyncThunk } from '@reduxjs/toolkit';
import { getCurrentSchoolId } from './currentSchool';
import { GetSubjectsResult, Subject, SubjectFormData } from '../types/subjectTypes';
import { FetchArgs } from '../types/types';




export const fetchSubjects = createAsyncThunk(
  'subjects/fetchSubjects',
  async ({ page, pageSize, search }: FetchArgs, { getState, rejectWithValue }) => {
    try {
      const result: GetSubjectsResult = await window.api.getAllSubjects({
        schoolId: getCurrentSchoolId(getState),
        page,
        pageSize,
        search,
      });

      if (!result.success) {
        return rejectWithValue(result.error || 'Failed to fetch Subjects');
      }

      return result;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Fetch subjects failed');
    }
  },
);

export const createSubject = createAsyncThunk(
  'subjects/createSubject',
  async (data: SubjectFormData, { getState, rejectWithValue }) => {
    try {
      console.log(data);
      const result = await window.api.createSubject({
        ...data,
        schoolId: getCurrentSchoolId(getState),
      });
      if (!result.success) {
        return rejectWithValue(result.error || 'Create subject failed');
      }
      console.log('data: ', result.data);
      return result.data as Subject;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Create subject failed');
    }
  },
);

export const updateSubject = createAsyncThunk(
  'subjects/updateSubject',
  async (
    { id, ...data }: { id: number } & SubjectFormData,
    { rejectWithValue },
  ) => {
    try {
      const result = await window.api.updateSubject({ id, ...data });
      if (!result.success) {
        return rejectWithValue(result.error || 'Update subject failed');
      }
      return result.data as Subject;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Update subject failed');
    }
  },
);

export const deleteSubject = createAsyncThunk(
  'subjects/deleteSubject',
  async (id: number, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteSubject(id);
      if (!result.success) {
        return rejectWithValue(result.error || 'Delete subject failed');
      }
      return id;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Delete subject failed');
    }
  },
);
