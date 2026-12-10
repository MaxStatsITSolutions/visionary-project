import type { ReactNode } from 'react';
import { Button } from '@mui/material';
import { isSupabaseConfigured, notConfiguredMessage } from '../../../lib/supabase';
import { useAppSelector } from '../../../store/hooks';
import { EmptyState, LoadingState } from '../../../components/common/StateViews';
import type { Navigate, NavigableScreen } from '../../../types/navigation';

/**
 * Shows the right message before any project data is requested:
 * accounts unavailable, sign-in still loading, or signed out.
 * The real protection is RLS in the database; this is only UX.
 */
export function ProjectsGate({
  children,
  onNavigate,
  returnTo = 'projects',
  wrap = (node) => node,
}: {
  children: ReactNode;
  onNavigate: Navigate;
  returnTo?: NavigableScreen;
  /** Frames the gate's own messages (e.g. under the screen's sheet header). */
  wrap?: (node: ReactNode) => ReactNode;
}) {
  const status = useAppSelector((state) => state.auth.status);

  if (!isSupabaseConfigured) {
    return wrap(
      <EmptyState
        title="Projects are not available here"
        description={notConfiguredMessage}
        action={
          <Button variant="outlined" onClick={() => onNavigate('explore')}>
            Explore the styles instead
          </Button>
        }
      />,
    );
  }
  if (status === 'loading') return wrap(<LoadingState label="Checking sign-in" />);
  if (status === 'signedOut') {
    return wrap(
      <EmptyState
        title="Sign in to see your projects"
        description="Your projects and room photos are private. Sign in with your email to open them."
        action={
          <Button variant="contained" onClick={() => onNavigate('auth', { returnTo })}>
            Sign in
          </Button>
        }
      />,
    );
  }
  return <>{children}</>;
}
