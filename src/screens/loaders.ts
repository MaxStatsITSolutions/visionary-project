import type { Screen } from '../types/navigation';

/**
 * Code for every screen except Home, loaded on demand (React.lazy in App).
 * Calling a loader early (hover / focus on a link) starts the download
 * before the click; the module system caches the result.
 */
export const screenLoaders = {
  explore: () => import('./ExploreScreen'),
  'how-it-works': () => import('./HowItWorksScreen'),
  studio: () => import('./StudioScreen'),
  projects: () => import('./ProjectsScreen'),
  'project-details': () => import('./ProjectDetailsScreen'),
  auth: () => import('./AuthScreen'),
  profile: () => import('./ProfileScreen'),
  privacy: () => import('./PrivacyScreen'),
} satisfies Record<Exclude<Screen, 'home'>, () => Promise<unknown>>;

export function prefetchScreen(screen: Screen) {
  if (screen !== 'home') screenLoaders[screen]().catch(() => undefined);
}
