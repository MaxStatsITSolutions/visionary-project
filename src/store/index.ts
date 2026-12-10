import { configureStore } from '@reduxjs/toolkit';
import navigationReducer from '../features/navigation/navigationSlice';
import authReducer from '../features/auth/authSlice';

// Shared state only (DEC-004): the current screen and the signed-in user are
// read by unrelated parts of the app (header, gates, screens). Everything
// else stays in local component state. Add a slice only for state like that.
export const store = configureStore({
  reducer: {
    navigation: navigationReducer,
    auth: authReducer,
  },
});

export type AppStore = typeof store;
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
