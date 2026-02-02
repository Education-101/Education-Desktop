import { createAppSlice } from "../createAppSlice";
import type { Class } from "../types";
import type { PayloadAction } from "@reduxjs/toolkit";

interface ClassState {
  items: Class[];
  loading: boolean;
  error: string | null;
  selectedClassId: number | null;
}

const initialState: ClassState = {
  items: [],
  loading: false,
  error: null,
  selectedClassId: null,
};

export const classSlice = createAppSlice({
  name: "classes",
  initialState,

  reducers: () => ({
    // ---------- Async Thunks ----------
  }),
});

export const {
  fetchClasses,
  fetchClassesByLevel,
  addClass,
  updateClass,
  deleteClass,
  selectClass,
  clearError,
} = classSlice.actions;

export default classSlice.reducer;
