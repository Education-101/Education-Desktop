import { createAsyncThunk } from '@reduxjs/toolkit';
import { getCurrentSchoolId } from './currentSchool';
import { GetSubjectsResult, Subject, SubjectFormData } from '../types/subjectTypes';
import { FetchArgs } from '../types/types';
import { errorMessage } from '../utils/errors';
import { t } from '../i18n';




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
        return rejectWithValue(result.error || t('Failed to fetch Subjects'));
      }

      return result;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Fetch subjects failed'));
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
        return rejectWithValue(result.error || t('Create subject failed'));
      }
      console.log('data: ', result.data);
      return result.data as Subject;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Create subject failed'));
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
        return rejectWithValue(result.error || t('Update subject failed'));
      }
      return result.data as Subject;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Update subject failed'));
    }
  },
);

export const deleteSubject = createAsyncThunk(
  'subjects/deleteSubject',
  async (id: number, { rejectWithValue }) => {
    try {
      const result = await window.api.deleteSubject(id);
      if (!result.success) {
        return rejectWithValue(result.error || t('Delete subject failed'));
      }
      return id;
    } catch (err) {
      return rejectWithValue(errorMessage(err, 'Delete subject failed'));
    }
  },
);
