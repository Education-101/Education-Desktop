import { createAsyncThunk } from '@reduxjs/toolkit';
import { CurrentUser } from '../types/authTypes';
import { errorMessage } from '../utils/errors';

type AuthCheck =
  | { status: 'needsSetup' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: CurrentUser };

/** On startup: first run? saved session still valid? */
export const checkAuth = createAsyncThunk<AuthCheck, void, { rejectValue: string }>(
  'auth/check',
  async (_, { rejectWithValue }) => {
    try {
      const status = await window.api.getAuthStatus();
      if (!status.success) return rejectWithValue(status.error);
      if (status.data.needsSetup) return { status: 'needsSetup' };
      const me = await window.api.getMe();
      return me.success ? { status: 'signedIn', user: me.data } : { status: 'signedOut' };
    } catch (err) {
      return rejectWithValue(errorMessage(err));
    }
  },
);

export const login = createAsyncThunk<
  CurrentUser,
  { email: string; password: string },
  { rejectValue: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const result = await window.api.login(credentials);
    if (!result.success) return rejectWithValue(result.error);
    return result.data.user;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

export const setupSuperAdmin = createAsyncThunk<
  CurrentUser,
  { name: string; email: string; password: string },
  { rejectValue: string }
>('auth/setup', async (data, { rejectWithValue }) => {
  try {
    const result = await window.api.setupSuperAdmin(data);
    if (!result.success) return rejectWithValue(result.error);
    return result.data.user;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

/** Signs out, then reloads so no previous user's data stays in memory. */
export const logout = createAsyncThunk('auth/logout', async () => {
  await window.api.logout().catch(() => undefined);
  window.location.reload();
});
