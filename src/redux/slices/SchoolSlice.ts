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
  pickedSchool: School | null; // school being edited in the form
  currentSchoolId: number | null; // school the whole app is working in
  loading: boolean;
  error: string | null;
}

const CURRENT_SCHOOL_KEY = 'currentSchoolId';

const loadCurrentSchoolId = (): number | null => {
  try {
    const id = Number(localStorage.getItem(CURRENT_SCHOOL_KEY));
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
};

const saveCurrentSchoolId = (id: number | null) => {
  try {
    if (id) localStorage.setItem(CURRENT_SCHOOL_KEY, String(id));
    else localStorage.removeItem(CURRENT_SCHOOL_KEY);
  } catch {
    // storage unavailable — selection just won't survive a restart
  }
};

/** Keep currentSchoolId pointing at an existing school. */
const ensureValidCurrent = (state: SchoolState) => {
  if (!state.schools.some((s) => s.id === state.currentSchoolId)) {
    state.currentSchoolId = state.schools[0]?.id ?? null;
    saveCurrentSchoolId(state.currentSchoolId);
  }
};

const initialState: SchoolState = {
  schools: [], // always an array, never null
  pickedSchool: null,
  currentSchoolId: loadCurrentSchoolId(),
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
    setCurrentSchool: (state, action: PayloadAction<number>) => {
      state.currentSchoolId = action.payload;
      saveCurrentSchoolId(action.payload);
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
          ensureValidCurrent(state);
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
          ensureValidCurrent(state);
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
        ensureValidCurrent(state);
      })
      .addCase(deleteSchool.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setPickedSchool, clearPickedSchool, setCurrentSchool } =
  schoolSlice.actions;
export default schoolSlice.reducer;
