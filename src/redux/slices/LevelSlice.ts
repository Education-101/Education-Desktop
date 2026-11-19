import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Level, LevelSummary } from '../../types/levelTypes';
import type { LevelSubject } from '../../types/levelSubjectType';
import { assignLevelSubjects, createLevel, deleteLevel, fetchLevels, updateLevel } from '../../api/level';
import { t } from '../../i18n';


interface LevelState {
  summary: LevelSummary;
  levels: Level[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize?: number;
  };
  loading: boolean;
  error: string | null;
  pickedLevel: Level | null;
  subjectsAssignedToLevel: LevelSubject[] | null;
}

const initialState: LevelState = {
  levels: [],
  pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
  loading: false,
  error: null,
  pickedLevel: null,
  summary: { totalStudents: 0, subjectsAssigned: 0, classFillPercent: 0 },
  subjectsAssignedToLevel:null
};

const LevelSlice = createSlice({
  name: 'subjects',
  initialState,
  reducers: {
    pickLevel: (state, action: PayloadAction<Level | null>) => {
      state.pickedLevel = action.payload;
    },
    clearPickedLevel: (state) => {
      state.pickedLevel = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /** fetch Levels **/
      .addCase(fetchLevels.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLevels.fulfilled, (state, action) => {
        state.loading = false;
        state.levels = action.payload.data || [];
        state.pagination = action.payload.pagination || initialState.pagination;
        state.summary = action.payload.summary ?? initialState.summary;
      })
      .addCase(fetchLevels.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Fetch failed');
      })
      /** assign Subjects to level **/
      .addCase(assignLevelSubjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(assignLevelSubjects.fulfilled, (state, action) => {
        state.loading = false;
        state.subjectsAssignedToLevel = action.payload.data || [];
      })
      .addCase(assignLevelSubjects.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || 'assign subjects to level failed';
      })

      /** create Level **/
      .addCase(createLevel.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createLevel.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createLevel.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Create failed');
      })

      /** update Level **/
      .addCase(updateLevel.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateLevel.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateLevel.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Update failed');
      })

      /** delete Level **/
      .addCase(deleteLevel.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteLevel.fulfilled, (state, action) => {
        state.loading = false;
        state.levels = state.levels.filter((t) => t.id !== action.payload);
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
      .addCase(deleteLevel.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string | undefined) || action.error.message || t('Delete failed');
      });
  },
});

export const { pickLevel, clearPickedLevel } =
  LevelSlice.actions;

export default LevelSlice.reducer;
