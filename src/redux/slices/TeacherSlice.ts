import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  fetchTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  teacherAvailability,
} from "../../api/teacher"
import { Teacher } from '../../types/teacherType';

interface TeacherState {
  teachers: Teacher[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize?: number;
  };
  loading: boolean;
  error: string | null;
  pickedTeacher: Teacher | null;
}

const initialState: TeacherState = {
  teachers: [],
  pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
  loading: false,
  error: null,
  pickedTeacher: null,
};

const teacherSlice = createSlice({
  name: 'teachers',
  initialState,
  reducers: {
    pickTeacher: (state, action: PayloadAction<Teacher | null>) => {
      state.pickedTeacher = action.payload;
    },
    clearPickedTeacher: (state) => {
      state.pickedTeacher = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /** fetchTeachers **/
      .addCase(fetchTeachers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTeachers.fulfilled, (state, action) => {
        state.loading = false;
        state.teachers = action.payload.data || [];
        state.pagination = action.payload.pagination || initialState.pagination;
      })
      .addCase(fetchTeachers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Fetch failed';
      })

      /** createTeacher **/
      .addCase(createTeacher.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createTeacher.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createTeacher.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Create failed';
      })

      /** updateTeacher **/
      .addCase(updateTeacher.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateTeacher.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateTeacher.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Update failed';
      })

      /** deleteTeacher **/
      .addCase(deleteTeacher.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteTeacher.fulfilled, (state, action) => {
        state.loading = false;
        state.teachers = state.teachers.filter((t) => t.id !== action.payload);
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
      .addCase(deleteTeacher.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Delete failed';
      })
      /** teacherAvailability **/
      .addCase(teacherAvailability.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(teacherAvailability.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(teacherAvailability.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Create failed';
      });
    
    
  },
});

export const { pickTeacher, clearPickedTeacher } =
  teacherSlice.actions;

export default teacherSlice.reducer;
