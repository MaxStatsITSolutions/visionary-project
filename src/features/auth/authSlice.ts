import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type AuthUser = {
  id: string;
  email: string | null;
  /** ISO dates from Supabase Auth (null when unknown). */
  createdAt: string | null;
  lastSignInAt: string | null;
};

export type SignOutReason = 'initial' | 'user' | 'ended';

type AuthState = {
  status: 'loading' | 'signedIn' | 'signedOut';
  user: AuthUser | null;
  /** When the current access token expires (Unix seconds). Supabase refreshes it automatically. */
  expiresAt: number | null;
  /** The session ended without the user signing out (expired, revoked, signed out elsewhere). */
  sessionEnded: boolean;
  /** An expired or invalid magic link was opened. */
  linkError: string | null;
  /** Supabase Auth could not be reached while starting up. */
  unavailable: boolean;
};

const initialState: AuthState = {
  status: 'loading',
  user: null,
  expiresAt: null,
  sessionEnded: false,
  linkError: null,
  unavailable: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<{ user: AuthUser; expiresAt: number | null }>) {
      state.status = 'signedIn';
      state.user = action.payload.user;
      state.expiresAt = action.payload.expiresAt;
      state.sessionEnded = false;
      state.linkError = null;
      state.unavailable = false;
    },
    signedOut(state, action: PayloadAction<SignOutReason | undefined>) {
      const wasSignedIn = state.status === 'signedIn';
      state.status = 'signedOut';
      state.user = null;
      state.expiresAt = null;
      state.sessionEnded = wasSignedIn && action.payload === 'ended';
    },
    linkFailed(state, action: PayloadAction<string>) {
      state.linkError = action.payload;
    },
    /** Start-up took too long or the SDK could not load: treat as signed out, say why. */
    authUnavailable(state) {
      if (state.status !== 'loading') return;
      state.status = 'signedOut';
      state.unavailable = true;
    },
    noticesCleared(state) {
      state.sessionEnded = false;
      state.linkError = null;
    },
  },
});

export const { signedIn, signedOut, linkFailed, authUnavailable, noticesCleared } = authSlice.actions;
export default authSlice.reducer;
