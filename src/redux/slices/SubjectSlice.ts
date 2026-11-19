import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Subject } from '../../types/subjectTypes';
import { createSubject, deleteSubject, fetchSubjects, updateSubject } from '../../api/subject';
import { t } from '../../i18n';


interface SubjectState {
  subjects: Subject[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize?: number;
  };
  loading: boolean;
  error: string | null;
  pickedSubject: Subject |  null;
}

const initialState: SubjectState = {
  subjects: [],
  pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
  loading: false,
  error: null,
  pickedSubject: null,
};

const SubjectSlice = createSlice({
  name: 'subjects',
  initialState,
  reducers: {
    pickSubject: (state, action: PayloadAction<Subject | null>) => {
      state.pickedSubject = action.payload;
    },
    clearPickedSubject: (state) => {
      state.pickedSubject = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /** fetchSubjects **/
      .addCase(fetchSubjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSubjects.fulfilled, (state, action) => {
        state.loading = false;
        state.subjects = action.payload.data || [];
        state.pagination = action.payload.pagination || initialState.pagination;
      })
      .addCase(fetchSubjects.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Fetch failed');
      })

      /** createSubject **/
      .addCase(createSubject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createSubject.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createSubject.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Create failed');
      })

      /** updateSubject **/
      .addCase(updateSubject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSubject.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateSubject.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Update failed');
      })

      /** deleteSubject **/
      .addCase(deleteSubject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteSubject.fulfilled, (state, action) => {
        state.loading = false;
        state.subjects = state.subjects.filter((t) => t.id !== action.payload);
        // Optionally update totalItems & totalPages
        state.pagination.totalItems = Math.max(
          0,
          state.pagination.totalItems - 1,
        );
        state.pagination.totalPages = Math.max(
          1,
          Math.ceil(
            state.pagination.totalItems / (state.pagination.pageSize || 1),
          ),
        );
      })
      .addCase(deleteSubject.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Delete failed');
      });
  },
});

export const { pickSubject, clearPickedSubject } =
  SubjectSlice.actions;

export default SubjectSlice.reducer;
