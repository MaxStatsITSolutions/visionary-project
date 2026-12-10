import type { Session } from '@supabase/supabase-js';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabase';
import type { AppDispatch } from '../../store';
import { authCallbackError, startupHash } from '../navigation/routes';
import { consumeUserSignOut } from './authService';
import { authUnavailable, linkFailed, signedIn, signedOut } from './authSlice';

/** How long start-up may take before the UI stops waiting (the session can still arrive later). */
const STARTUP_TIMEOUT_MS = 10_000;

function toPayload(session: Session) {
  const { user } = session;
  return {
    user: {
      id: user.id,
      email: user.email ?? null,
      createdAt: user.created_at ?? null,
      lastSignInAt: user.last_sign_in_at ?? null,
    },
    expiresAt: session.expires_at ?? null,
  };
}

/**
 * Keeps Redux in sync with Supabase Auth. Call it ONCE, when the app starts.
 * The SDK is loaded here (not in the first chunk) and reads a magic-link
 * session from the URL by itself (detectSessionInUrl).
 */
export async function startAuthListener(dispatch: AppDispatch) {
  const linkError = authCallbackError(startupHash);
  if (linkError) dispatch(linkFailed(linkError));

  // Demo mode: there is no Supabase, so nobody can be signed in.
  if (!isSupabaseConfigured) {
    dispatch(signedOut('initial'));
    return;
  }

  const watchdog = window.setTimeout(() => dispatch(authUnavailable()), STARTUP_TIMEOUT_MS);

  let supabase;
  try {
    supabase = await getSupabase();
  } catch (error) {
    console.error('Auth: could not load the Supabase client', error);
    window.clearTimeout(watchdog);
    dispatch(authUnavailable());
    return;
  }
  if (!supabase) return;

  // Supabase calls this right away with the saved session (INITIAL_SESSION),
  // and again on SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED and USER_UPDATED.
  // Only dispatch here: other Supabase calls inside this callback can deadlock.
  supabase.auth.onAuthStateChange((event, session) => {
    window.clearTimeout(watchdog);
    if (session) {
      dispatch(signedIn(toPayload(session)));
      return;
    }
    if (event === 'INITIAL_SESSION') dispatch(signedOut('initial'));
    else dispatch(signedOut(consumeUserSignOut() ? 'user' : 'ended'));
  });
}
