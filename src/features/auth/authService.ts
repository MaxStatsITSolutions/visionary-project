import type { AuthError } from '@supabase/supabase-js';
import { isDemoMode, requireSupabase } from '../../lib/supabase';
import { demoSignIn, demoSignOut } from '../demo/demoBackend';
import type { NavigableScreen } from '../../types/navigation';

// Every function here throws an Error with a message that is safe to show to the user.

function friendlyMessage(error: Pick<AuthError, 'message' | 'status' | 'code'>): string {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') {
    return 'Too many sign-in emails were requested. Please wait a few minutes and try again.';
  }
  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
    return 'This email address is not valid.';
  }
  if (error.code === 'signup_disabled' || error.code === 'otp_disabled') {
    return 'New accounts are not open at the moment.';
  }
  if (/fetch|network/i.test(error.message)) {
    return 'Network problem. Check your internet connection and try again.';
  }
  console.error('Auth:', error);
  return 'We could not send the sign-in link. Please try again.';
}

/**
 * Where the email link returns to. At the site root this is exactly
 * `window.location.origin` (e.g. http://localhost:5173), which must be listed
 * under Supabase → Authentication → URL Configuration → Redirect URLs.
 * When the site is served from a sub-path, that path is kept.
 */
export function authRedirectUrl() {
  const path = window.location.pathname === '/' ? '' : window.location.pathname;
  return `${window.location.origin}${path}`;
}

/** Sends a sign-in link. New emails get an account automatically (= register). */
export async function sendMagicLink(email: string): Promise<void> {
  // Demo mode: no email; the demo account is signed in straight away.
  if (isDemoMode) return demoSignIn(email);
  const supabase = await requireSupabase();
  let result: Awaited<ReturnType<typeof supabase.auth.signInWithOtp>>;
  try {
    result = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: authRedirectUrl() } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(friendlyMessage({ message, status: undefined, code: undefined }));
  }
  if (result.error) throw new Error(friendlyMessage(result.error));
}

let userRequestedSignOut = false;

/** True once after the user pressed "Sign out" (the listener uses it to tell why a session ended). */
export function consumeUserSignOut() {
  const value = userRequestedSignOut;
  userRequestedSignOut = false;
  return value;
}

export async function signOut(): Promise<void> {
  if (isDemoMode) {
    userRequestedSignOut = true;
    return demoSignOut();
  }
  const supabase = await requireSupabase();
  userRequestedSignOut = true;
  // scope 'local' ends the session in this browser even when offline.
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) {
    userRequestedSignOut = false;
    console.error('Auth: sign out failed', error);
    throw new Error('We could not sign you out. Please try again.');
  }
}

// ---- Where to go after the magic link brings the user back ----------------

const RETURN_KEY = 'visionary:auth-return';
const RETURN_TTL_MS = 60 * 60 * 1000; // the email link is valid for about an hour

/** Remember a screen to open after signing in (e.g. Studio with an unsaved draft). */
export function rememberReturnTo(screen: NavigableScreen) {
  try {
    localStorage.setItem(RETURN_KEY, JSON.stringify({ screen, at: Date.now() }));
  } catch {
    /* storage unavailable: the user lands on My projects instead */
  }
}

/** The remembered screen, once; null when there is none or it is too old. */
export function consumeReturnTo(): NavigableScreen | null {
  try {
    const raw = localStorage.getItem(RETURN_KEY);
    localStorage.removeItem(RETURN_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { screen?: NavigableScreen; at?: number };
    if (!data.screen || typeof data.at !== 'number' || Date.now() - data.at > RETURN_TTL_MS) return null;
    return data.screen;
  } catch {
    return null;
  }
}
