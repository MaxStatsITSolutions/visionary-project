import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Box, Button, Snackbar } from '@mui/material';
import type { Navigate, NavigableScreen, Screen } from './types/navigation';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { navigateTo } from './features/navigation/navigationSlice';
import { startupAuthCallback } from './features/navigation/routes';
import { consumeReturnTo } from './features/auth/authService';
import { noticesCleared } from './features/auth/authSlice';
import { AppHeader } from './components/layout/AppHeader';
import { AppFooter } from './components/layout/AppFooter';
import { SkipLink } from './components/layout/SkipLink';
import { ScreenBoundary } from './components/common/ScreenBoundary';
import { LoadingState } from './components/common/StateViews';
import { HomeScreen } from './screens/HomeScreen';
import { screenLoaders } from './screens/loaders';
import { colors, layout } from './theme/tokens';
import { IntroContext } from './motion/IntroContext';
import { Preloader } from './motion/Preloader';
import { Cursor } from './motion/Cursor';
import { MotionNotice } from './motion/MotionToggle';
import { MOTION_EVENT } from './motion/preference';

// Home ships in the first chunk; every other screen loads when it is opened
// (or earlier, when its link is hovered — see screens/loaders.ts).
const loaders = screenLoaders;
const ExploreScreen = lazy(() => loaders.explore().then((m) => ({ default: m.ExploreScreen })));
const HowItWorksScreen = lazy(() => loaders['how-it-works']().then((m) => ({ default: m.HowItWorksScreen })));
const StudioScreen = lazy(() => loaders.studio().then((m) => ({ default: m.StudioScreen })));
const ProjectsScreen = lazy(() => loaders.projects().then((m) => ({ default: m.ProjectsScreen })));
const ProjectDetailsScreen = lazy(() => loaders['project-details']().then((m) => ({ default: m.ProjectDetailsScreen })));
const AuthScreen = lazy(() => loaders.auth().then((m) => ({ default: m.AuthScreen })));
const ProfileScreen = lazy(() => loaders.profile().then((m) => ({ default: m.ProfileScreen })));
const PrivacyScreen = lazy(() => loaders.privacy().then((m) => ({ default: m.PrivacyScreen })));

const TITLES: Record<Screen, string> = {
  home: 'Home',
  explore: 'Explore',
  'how-it-works': 'How it works',
  studio: 'Studio',
  projects: 'My projects',
  'project-details': 'Project',
  auth: 'Sign in',
  profile: 'Profile',
  privacy: 'Privacy',
};

/** Inner screens draw their own sheet header under the fixed site header. */
function ScreenFrame({ children }: { children: ReactNode }) {
  return <Box sx={{ pb: { xs: 10, md: 14 }, minHeight: '70vh' }}>{children}</Box>;
}

function ScreenLoading() {
  return (
    <Box sx={{ maxWidth: layout.maxWidth, mx: 'auto', px: { xs: `${layout.gutter.xs}px`, md: `${layout.gutter.md}px` }, pt: `${layout.headerHeight + 64}px`, pb: 12, minHeight: '70vh' }}>
      <LoadingState label="Opening sheet" />
    </Box>
  );
}

function renderScreen(current: Screen, navigate: Navigate, projectId: string | null) {
  switch (current) {
    case 'home':
      return <HomeScreen onNavigate={navigate} />;
    case 'explore':
      return <ExploreScreen onNavigate={navigate} />;
    case 'how-it-works':
      return <HowItWorksScreen onNavigate={navigate} />;
    case 'studio':
      return <StudioScreen onNavigate={navigate} />;
    case 'projects':
      return <ProjectsScreen onNavigate={navigate} />;
    case 'project-details':
      return <ProjectDetailsScreen projectId={projectId} onNavigate={navigate} />;
    case 'auth':
      return <AuthScreen onNavigate={navigate} />;
    case 'profile':
      return <ProfileScreen onNavigate={navigate} />;
    case 'privacy':
      return <PrivacyScreen onNavigate={navigate} />;
  }
}

export default function App() {
  const dispatch = useAppDispatch();
  const current = useAppSelector((state) => state.navigation.currentScreen);
  const selectedProjectId = useAppSelector((state) => state.navigation.selectedProjectId);
  const authStatus = useAppSelector((state) => state.auth.status);
  const sessionEnded = useAppSelector((state) => state.auth.sessionEnded);

  // The curtain only belongs to the homepage; deep links open straight away.
  const [firstScreen] = useState(current);
  const [introDone, setIntroDone] = useState(firstScreen !== 'home');
  const finishIntro = useCallback(() => setIntroDone(true), []);

  // Motion toggled (or the OS setting changed): remount the page so every
  // effect re-reads the preference. The preloader only runs on first load.
  const [motionKey, setMotionKey] = useState(0);
  useEffect(() => {
    const onChange = () => setMotionKey((k) => k + 1);
    window.addEventListener(MOTION_EVENT, onChange);
    return () => window.removeEventListener(MOTION_EVENT, onChange);
  }, []);

  const navigate = useCallback<Navigate>((screen, intent) => dispatch(navigateTo(screen, intent)), [dispatch]);

  // Every screen change (link, Back / Forward): title, top of page, focus.
  const firstRender = useRef(true);
  useEffect(() => {
    document.title = current === 'home' ? 'VISIONARY — AI Home Transformation' : `${TITLES[current]} — VISIONARY`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Keyboard and screen-reader users continue from the new content.
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [current, selectedProjectId]);

  // Back from a magic link (this tab, or another tab that shares the session):
  // continue where the visitor asked to sign in, otherwise My projects.
  const previousAuth = useRef(authStatus);
  useEffect(() => {
    const before = previousAuth.current;
    previousAuth.current = authStatus;
    if (authStatus !== 'signedIn') return;
    const freshSignIn = before === 'signedOut' || (before === 'loading' && startupAuthCallback === 'session');
    if (!freshSignIn) return;
    const target: NavigableScreen | null = consumeReturnTo();
    if (target) navigate(target);
    else if (current === 'auth') navigate('projects');
  }, [authStatus, current, navigate]);

  return (
    <IntroContext.Provider value={introDone}>
      <Fragment key={motionKey}>
        {motionKey === 0 && firstScreen === 'home' && <Preloader onDone={finishIntro} />}
        <MotionNotice />
        <Cursor />
        <SkipLink />
        <AppHeader current={current} onNavigate={navigate} />
        {/* Main slides up over the footer, which waits underneath (sticky). */}
        <Box
          component="main"
          id="main"
          tabIndex={-1}
          sx={{
            outline: 'none',
            position: 'relative',
            zIndex: 1,
            bgcolor: colors.canvas,
            boxShadow: '0 40px 80px -40px rgba(25,27,26,0.35)',
          }}
        >
          <ScreenBoundary resetKey={`${current}:${selectedProjectId ?? ''}`}>
            <Suspense fallback={<ScreenLoading />}>
              {current === 'home' ? renderScreen(current, navigate, selectedProjectId) : <ScreenFrame>{renderScreen(current, navigate, selectedProjectId)}</ScreenFrame>}
            </Suspense>
          </ScreenBoundary>
        </Box>
        <Box sx={{ position: { md: 'sticky' }, bottom: 0, zIndex: 0 }}>
          <AppFooter onNavigate={navigate} />
        </Box>

        <Snackbar open={sessionEnded} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
          <Alert
            severity="warning"
            variant="filled"
            onClose={() => dispatch(noticesCleared())}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  dispatch(noticesCleared());
                  navigate('auth', { returnTo: current === 'project-details' ? 'projects' : (current as NavigableScreen) });
                }}
              >
                Sign in
              </Button>
            }
            sx={{ alignItems: 'center', bgcolor: colors.ink, color: colors.canvas }}
          >
            Your session has ended. Sign in again to keep working on your projects.
          </Alert>
        </Snackbar>
      </Fragment>
    </IntroContext.Provider>
  );
}
