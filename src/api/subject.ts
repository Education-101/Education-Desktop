import { createAsyncThunk } from '@reduxjs/toolkit';
import { GetSubjectsResult, Subject, SubjectFormData } from '../types/subjectTypes';


interface FetchSubjectsArgs {
  page: number;
  pageSize: number;
  search: string;
}

export const fetchSubjects = createAsyncThunk(
  'subjects/fetchSubjects',
  async (
    { page, pageSize, search }: FetchSubjectsArgs,
    { rejectWithValue },
  ) => {
    try {
      const result: GetSubjectsResult = await window.api.getAllSubjects({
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
  'subjects/createSubjects',
  async (data: SubjectFormData, { rejectWithValue }) => {
    try {
      console.log(data);
      const result = await window.api.createSubject(data);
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
  'subjects/updateSubjects',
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
  'subjects/deleteSubjects',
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
