import type { AppStore } from '../../store';
import { routeRestored } from './navigationSlice';
import { hashFor, parseHash, sameRoute, startupAuthCallback } from './routes';

/**
 * Mirrors Redux navigation in the URL hash with the native History API
 * (no routing library). Call once at start-up.
 *
 * - App navigation pushes a history entry (`#/explore`).
 * - Back / Forward restores the screen from the hash.
 * - Supabase's own hash (`#access_token=…`) is never touched while it is
 *   being read; when supabase-js clears it, that is not treated as "Back".
 */
export function startHistorySync(store: AppStore) {
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

  // An expired / invalid magic link: the error is shown on the sign-in screen,
  // so replace the error hash with that screen's address.
  if (startupAuthCallback === 'error') {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#/sign-in`);
  }

  let lastHash = window.location.hash;

  const onLocationChange = () => {
    const hash = window.location.hash;
    if (hash === lastHash) return;
    const cameFromRoute = parseHash(lastHash) !== null;
    lastHash = hash;
    const route = parseHash(hash);
    if (!route) return; // not one of our hashes
    if (route.screen === 'home' && !cameFromRoute) return; // supabase-js cleared its token hash
    const nav = store.getState().navigation;
    if (sameRoute(route, { screen: nav.currentScreen, projectId: nav.selectedProjectId })) return;
    store.dispatch(routeRestored(route));
  };
  window.addEventListener('popstate', onLocationChange);
  window.addEventListener('hashchange', onLocationChange);

  let previous = store.getState().navigation;
  store.subscribe(() => {
    const nav = store.getState().navigation;
    if (nav.currentScreen === previous.currentScreen && nav.selectedProjectId === previous.selectedProjectId) {
      previous = nav;
      return;
    }
    previous = nav;
    const route = { screen: nav.currentScreen, projectId: nav.selectedProjectId };
    if (sameRoute(parseHash(window.location.hash), route)) return; // already there (Back / Forward)
    const next = hashFor(route);
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${next}`);
    lastHash = window.location.hash;
  });
}
