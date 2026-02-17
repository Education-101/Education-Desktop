import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { School } from '../../types/schoolTypes';
import {
  createSchool,
  deleteSchool,
  fetchSchool,
  updateSchool,
} from '../../api/school';

interface SchoolState {
  schools: School[];
  pickedSchool: School | null;
  loading: boolean;
  error: string | null;
}

const initialState: SchoolState = {
  schools: [], // always an array, never null
  pickedSchool: null,
  loading: false,
  error: null,
};

const schoolSlice = createSlice({
  name: 'school',
  initialState,
  reducers: {
    setPickedSchool: (state, action: PayloadAction<School | null>) => {
      state.pickedSchool = action.payload;
    },
    clearPickedSchool: (state) => {
      state.pickedSchool = null;
    },
  },
  extraReducers: (builder) => {
    builder

      /** FETCH — returns School[] **/
      .addCase(fetchSchool.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchSchool.fulfilled,
        (state, action: PayloadAction<School[]>) => {
          state.loading = false;
          state.schools = action.payload ?? []; // guard against null API response
        },
      )
      .addCase(fetchSchool.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      /** CREATE — returns the new School **/
      .addCase(createSchool.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        createSchool.fulfilled,
        (state, action: PayloadAction<School>) => {
          state.loading = false;
          state.schools.push(action.payload);
        },
      )
      .addCase(createSchool.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      /** UPDATE — returns the updated School **/
      .addCase(updateSchool.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        updateSchool.fulfilled,
        (state, action: PayloadAction<School>) => {
          state.loading = false;
          const idx = state.schools.findIndex(
            (s) => s.id === action.payload.id,
          );
          if (idx !== -1) state.schools[idx] = action.payload;
        },
      )
      .addCase(updateSchool.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      /** DELETE — action.meta.arg is the id passed to deleteSchool(id) **/
      .addCase(deleteSchool.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteSchool.fulfilled, (state, action) => {
        state.loading = false;
        state.schools = state.schools.filter((s) => s.id !== action.meta.arg);
        state.pickedSchool = null;
      })
      .addCase(deleteSchool.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setPickedSchool, clearPickedSchool } = schoolSlice.actions;
export default schoolSlice.reducer;
