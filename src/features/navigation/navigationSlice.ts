import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RoomCode, StyleCode } from '../../content/taxonomy';
import { initialRoute, type Route } from './routes';

// Every screen from §4 of the project spec. Navigation lives in Redux state
// (no React Router, DEC-003); the URL hash mirrors it (routes.ts, DEC-020).
export type Screen =
  | 'home'
  | 'explore'
  | 'how-it-works'
  | 'studio'
  | 'projects'
  | 'project-details'
  | 'auth'
  | 'profile'
  | 'privacy';

export type NavigableScreen = Exclude<Screen, 'project-details'>;

/**
 * What the next screen should start with: a direction or room chosen on Home
 * or Explore (prefills Studio, filters Explore), or where to return after
 * signing in. Lives for one visit; any new navigation replaces it.
 */
export type NavigationIntent = {
  style?: StyleCode;
  room?: RoomCode;
  returnTo?: NavigableScreen;
};

type NavigationState = {
  currentScreen: Screen;
  // Set when currentScreen is 'project-details'.
  selectedProjectId: string | null;
  intent: NavigationIntent | null;
};

const start = initialRoute();

const initialState: NavigationState = {
  currentScreen: start.screen,
  selectedProjectId: start.projectId,
  intent: null,
};

const navigationSlice = createSlice({
  name: 'navigation',
  initialState,
  reducers: {
    navigateTo: {
      reducer(state, action: PayloadAction<{ screen: NavigableScreen; intent: NavigationIntent | null }>) {
        state.currentScreen = action.payload.screen;
        state.selectedProjectId = null;
        state.intent = action.payload.intent;
      },
      prepare(screen: NavigableScreen, intent?: NavigationIntent | null) {
        return { payload: { screen, intent: intent ?? null } };
      },
    },
    openProject(state, action: PayloadAction<string>) {
      state.currentScreen = 'project-details';
      state.selectedProjectId = action.payload;
      state.intent = null;
    },
    /** Back / Forward in the browser, or a changed URL hash. */
    routeRestored(state, action: PayloadAction<Route>) {
      state.currentScreen = action.payload.screen;
      state.selectedProjectId = action.payload.projectId;
      state.intent = null;
    },
  },
});

export const { navigateTo, openProject, routeRestored } = navigationSlice.actions;
export default navigationSlice.reducer;
