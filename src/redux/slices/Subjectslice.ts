import { createAppSlice } from "../createAppSlice";
import type { Subject } from "../types";
import type { PayloadAction } from "@reduxjs/toolkit";

interface SubjectState {
  items: Subject[];
  loading: boolean;
  error: string | null;
  selectedSubjectId: number | null;
}

const initialState: SubjectState = {
  items: [],
  loading: false,
  error: null,
  selectedSubjectId: null,
};

export const subjectSlice = createAppSlice({
  name: "classes",
  initialState,

  reducers: (create) => ({
    // ---------- Async Thunks ----------
  }),
});

export const {} = subjectSlice.actions;

export default subjectSlice.reducer;
