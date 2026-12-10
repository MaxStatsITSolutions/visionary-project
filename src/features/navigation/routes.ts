import type { Screen } from './navigationSlice';

/**
 * Screen ⇄ URL hash. Navigation state lives in Redux (DEC-003, no routing
 * library); the hash only mirrors it so the browser's Back / Forward buttons,
 * reloads and shared links work (DEC-020). Hashes work on any static host
 * without server rewrites.
 *
 * Supabase's magic link returns with its own hash (`#access_token=…` or
 * `#error=…`). Those are not routes: they are left alone for supabase-js.
 */

export type Route = { screen: Screen; projectId: string | null };

const PATHS: Record<Exclude<Screen, 'project-details'>, string> = {
  home: '',
  explore: 'explore',
  'how-it-works': 'how-it-works',
  studio: 'studio',
  projects: 'projects',
  auth: 'sign-in',
  profile: 'profile',
  privacy: 'privacy',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function hashFor(route: Route): string {
  if (route.screen === 'project-details') return route.projectId ? `#/projects/${route.projectId}` : '#/projects';
  const path = PATHS[route.screen];
  return path ? `#/${path}` : '';
}

/** A route for the hash, or null when the hash is not ours (auth callback, `#main`). */
export function parseHash(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { screen: 'home', projectId: null };
  if (!hash.startsWith('#/')) return null;
  const [first = '', second] = hash.slice(2).split(/[/?]/);
  if (first === 'projects' && second) {
    return UUID.test(second) ? { screen: 'project-details', projectId: second.toLowerCase() } : { screen: 'projects', projectId: null };
  }
  const screen = (Object.keys(PATHS) as (keyof typeof PATHS)[]).find((s) => PATHS[s] === first);
  return { screen: screen ?? 'home', projectId: null };
}

export const sameRoute = (a: Route | null, b: Route) => Boolean(a && a.screen === b.screen && a.projectId === b.projectId);

/** What kind of Supabase auth redirect a hash is, if any. */
export function authCallbackKind(hash: string): 'session' | 'error' | null {
  if (hash.startsWith('#/')) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.get('access_token')) return 'session';
  if (params.get('error') || params.get('error_code') || params.get('error_description')) return 'error';
  return null;
}

/** A sentence for the person who opened an expired or invalid sign-in link. */
export function authCallbackError(hash: string): string | null {
  if (authCallbackKind(hash) !== 'error') return null;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const code = params.get('error_code') ?? '';
  if (code === 'otp_expired' || /expired|invalid/i.test(params.get('error_description') ?? '')) {
    return 'This sign-in link has expired or was already used. Enter your email to get a new one.';
  }
  return 'We could not sign you in with that link. Enter your email to get a new one.';
}

/** The URL hash the page was opened with (read once, before anything changes it). */
export const startupHash = typeof window === 'undefined' ? '' : window.location.hash;
export const startupAuthCallback = authCallbackKind(startupHash);

export function initialRoute(): Route {
  // Returning from a magic link: show the sign-in screen while the session is read.
  if (startupAuthCallback) return { screen: 'auth', projectId: null };
  return parseHash(startupHash) ?? { screen: 'home', projectId: null };
}
