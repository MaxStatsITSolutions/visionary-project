import type { SupabaseClient } from '@supabase/supabase-js';

// Only these two public values may ever be VITE_* variables (spec §10.3).
// Never put a service_role key, database password or AI key here.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

function isUsableUrl(value: string | undefined): value is string {
  if (!value || value.includes('YOUR_PROJECT_REF')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

/**
 * True when both public Supabase values are present. Without them the site
 * runs in demo mode: every public screen works, accounts and projects don't.
 */
export const isSupabaseConfigured =
  isUsableUrl(url) && Boolean(publishableKey) && !publishableKey!.startsWith('YOUR_');

/**
 * Demo mode: no Supabase values in this build. Sign-in and projects are then
 * simulated in this browser only (src/features/demo/demoBackend.ts) and every
 * account screen says so. Setting the two values above turns it off.
 */
export const isDemoMode = !isSupabaseConfigured;

/** Shown on the account screens while demo mode is on. */
export const demoModeMessage =
  'Demo mode: Supabase is not connected. Sign-in is simulated (no email is sent) and projects and photos are kept only in this browser.';

/** Host of the configured project, for developer diagnostics only. */
export const supabaseHost = isSupabaseConfigured ? new URL(url!).host : null;

/** Message for screens that need Supabase in a build without it. */
export const notConfiguredMessage = import.meta.env.DEV
  ? 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart npm run dev.'
  : 'Accounts and projects are not available in this preview of VISIONARY.';

let clientPromise: Promise<SupabaseClient> | null = null;

/**
 * The Supabase client. The SDK is loaded on demand, so it is not part of the
 * first JavaScript chunk. Resolves to null in demo mode. If loading fails
 * (offline), the next call tries again.
 */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  clientPromise ??= import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient(url!, publishableKey!, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      }),
    )
    .catch((error: unknown) => {
      clientPromise = null;
      throw error;
    });
  return clientPromise;
}

/** Like getSupabase, but throws an Error whose message is safe to show. */
export async function requireSupabase(): Promise<SupabaseClient> {
  let client: SupabaseClient | null;
  try {
    client = await getSupabase();
  } catch {
    throw new Error('Network problem. Check your internet connection and try again.');
  }
  if (!client) throw new Error(notConfiguredMessage);
  return client;
}
