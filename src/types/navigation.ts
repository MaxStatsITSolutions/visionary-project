import type { NavigableScreen, NavigationIntent, Screen } from '../features/navigation/navigationSlice';

export type { NavigableScreen, NavigationIntent, Screen };

/** Go to a screen; `intent` optionally prefills it (see NavigationIntent). */
export type Navigate = (screen: NavigableScreen, intent?: NavigationIntent) => void;
