import React from 'react';
import ReactDOM from 'react-dom/client';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { Provider } from 'react-redux';
import App from './App';
import { store } from './store';
import { theme } from './theme/theme';
import './index.css';
import { startAuthListener } from './features/auth/authListener';
import { startHistorySync } from './features/navigation/history';

startHistorySync(store);
void startAuthListener(store.dispatch);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </Provider>
  </React.StrictMode>,
);
