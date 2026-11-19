import { createSlice } from '@reduxjs/toolkit';
import { checkAuth, login, setupSuperAdmin } from '../../api/auth';
import { CurrentUser } from '../../types/authTypes';
import { t } from '../../i18n';

interface AuthState {
  status: 'checking' | 'needsSetup' | 'signedOut' | 'signedIn' | 'unreachable';
  user: CurrentUser | null;
  submitting: boolean;
  error: string | null;
}

const initialState: AuthState = {
  status: 'checking',
  user: null,
  submitting: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** The server rejected the saved session (expired, revoked, deactivated). */
    sessionExpired: (state) => {
      state.status = 'signedOut';
      state.user = null;
      state.error = t('Your session ended. Please sign in again.');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkAuth.pending, (state) => {
        state.status = 'checking';
        state.error = null;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.status = action.payload.status;
        state.user = action.payload.status === 'signedIn' ? action.payload.user : null;
      })
      .addCase(checkAuth.rejected, (state, action) => {
        state.status = 'unreachable';
        state.error = action.payload ?? t('Cannot reach the server');
      });

    for (const thunk of [login, setupSuperAdmin]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.submitting = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.submitting = false;
          state.status = 'signedIn';
          state.user = action.payload;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.submitting = false;
          state.error = action.payload ?? t('Something went wrong');
        });
    }
  },
});

export const { sessionExpired } = authSlice.actions;
export default authSlice.reducer;
