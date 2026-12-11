import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { signOut } from '../features/auth/authService';
import { countMyProjects } from '../features/projects/projectsService';
import { formatDate } from '../features/projects/format';
import { isDemoMode } from '../lib/supabase';
import { DemoNotice } from '../features/demo/DemoNotice';
import { useAppSelector } from '../store/hooks';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';
import { EmptyState, LoadingState } from '../components/common/StateViews';
import { colors, fonts } from '../theme/tokens';
import type { Navigate } from '../types/navigation';

const cell = { px: 1.5, py: 1.25, borderBottom: `1px solid ${colors.ink}`, fontFamily: fonts.mono, fontSize: '0.78rem', letterSpacing: '0.03em', lineHeight: 1.5 } as const;

function timeOf(unixSeconds: number | null) {
  if (!unixSeconds) return null;
  return new Date(unixSeconds * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

type Count = { status: 'loading' } | { status: 'ready'; count: number } | { status: 'error'; message: string };

function ProjectCount({ onNavigate }: { onNavigate: Navigate }) {
  const [count, setCount] = useState<Count>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    countMyProjects()
      .then((n) => !cancelled && setCount({ status: 'ready', count: n }))
      .catch((err: unknown) => !cancelled && setCount({ status: 'error', message: err instanceof Error ? err.message : 'We could not count your projects.' }));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <Box sx={{ border: `1px solid ${colors.ink}`, p: { xs: 2.5, md: 3 }, display: 'grid', gap: 2, bgcolor: colors.white }}>
      <Typography variant="overline" component="h2" sx={{ m: 0 }}>
        Project access
      </Typography>
      <Box aria-live="polite">
        {count.status === 'loading' && (
          <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <CircularProgress size={16} thickness={4} sx={{ color: colors.copper }} aria-hidden />
            <Typography variant="body2">Counting your projects…</Typography>
          </Box>
        )}
        {count.status === 'ready' && (
          <Typography variant="h2" component="p" sx={{ m: 0 }}>
            {String(count.count).padStart(2, '0')}
            <Typography component="span" variant="overline" color="text.secondary" sx={{ ml: 1.5 }}>
              {count.count === 1 ? 'project' : 'projects'}
            </Typography>
          </Typography>
        )}
        {count.status === 'error' && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setCount({ status: 'loading' });
                  setAttempt((n) => n + 1);
                }}
              >
                Retry
              </Button>
            }
          >
            {count.message}
          </Alert>
        )}
      </Box>
      <Typography variant="body2" color="text.secondary">
        {isDemoMode
          ? 'Demo mode: these projects are kept in this browser only. With Supabase connected, Row Level Security in the database limits them to this account.'
          : 'Only this account can open these projects and their photos; the database enforces it with Row Level Security.'}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Button variant="contained" onClick={() => onNavigate('projects')}>
          Open my projects
        </Button>
        <Button variant="outlined" onClick={() => onNavigate('studio')}>
          New project
        </Button>
      </Box>
    </Box>
  );
}

export function ProfileScreen({ onNavigate }: { onNavigate: Navigate }) {
  const { status, user, expiresAt, unavailable } = useAppSelector((state) => state.auth);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch (err) {
      setSignOutError(err instanceof Error ? err.message : 'We could not sign you out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }

  let body: ReactNode;
  if (status === 'loading') {
    body = <LoadingState label="Checking your session" />;
  } else if (status === 'signedOut' || !user) {
    body = (
      <EmptyState
        title="You are not signed in"
        description={
          unavailable
            ? 'We could not reach the sign-in service. Check your connection, then sign in again.'
            : 'Sign in with your email to see your account, your session and your projects.'
        }
        action={
          <Button variant="contained" onClick={() => onNavigate('auth', { returnTo: 'profile' })}>
            Sign in
          </Button>
        }
      />
    );
  } else {
    const renews = timeOf(expiresAt);
    const rows: [string, string][] = [
      ['Email', user.email ?? 'Not available'],
      ['Account ID', `${user.id.slice(0, 8)}…${user.id.slice(-4)}`],
      ['Member since', user.createdAt ? formatDate(user.createdAt) : '—'],
      ['Last sign-in', user.lastSignInAt ? formatDate(user.lastSignInAt) : '—'],
      ['Session', renews ? `Active in this browser · token renews automatically (current one until ${renews})` : 'Active in this browser'],
      ['Sign-in method', isDemoMode ? 'Demo sign-in (simulated, no email sent)' : 'Email link (no password)'],
    ];
    body = (
      <Box sx={{ ...gridSx, rowGap: 5, alignItems: 'start' }}>
        <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 7' }, display: 'grid', gap: 3, minWidth: 0 }}>
          <Box>
            <Typography variant="overline" component="h2" sx={{ m: 0, mb: 1 }}>
              Identity
            </Typography>
            <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '160px 1fr' }, border: `1px solid ${colors.ink}`, bgcolor: colors.white }}>
              {rows.map(([k, v], i) => (
                <Box key={k} sx={{ display: 'contents' }}>
                  <Box
                    component="dt"
                    sx={{
                      ...cell,
                      color: colors.inkSoft,
                      textTransform: 'uppercase',
                      borderRight: { sm: `1px solid ${colors.ink}` },
                      borderBottom: { xs: 0, sm: i === rows.length - 1 ? 0 : `1px solid ${colors.ink}` },
                      pb: { xs: 0, sm: 1.25 },
                    }}
                  >
                    {k}
                  </Box>
                  <Box component="dd" sx={{ ...cell, m: 0, overflowWrap: 'anywhere', ...(i === rows.length - 1 && { borderBottom: 0 }) }}>
                    {v}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gap: 1.5, justifyItems: 'start' }}>
            <Typography variant="overline" component="h2" sx={{ m: 0 }}>
              Session
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520 }}>
              Signing out ends the session in this browser. Your projects stay saved in your account.
            </Typography>
            {signOutError && (
              <Alert severity="error" sx={{ width: '100%' }}>
                {signOutError}
              </Alert>
            )}
            <Button
              variant="outlined"
              onClick={handleSignOut}
              disabled={signingOut}
              startIcon={signingOut ? <CircularProgress size={16} color="inherit" aria-hidden /> : undefined}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </Box>
        </Box>

        <Box sx={{ gridColumn: { xs: '1 / -1', md: '9 / -1' }, display: 'grid', gap: 3 }}>
          <ProjectCount onNavigate={onNavigate} />
          <Box component="aside" aria-label="About your account">
            <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0, pb: 1, borderBottom: `1px solid ${colors.ink}` }}>
              Notes
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              Your account is your email address; there is no password to change. To remove a project and its photo, open it and choose Delete. Changing the
              email address or deleting the whole account is not available in the app yet.
            </Typography>
            <Button variant="text" color="inherit" size="small" sx={{ px: 0, mt: 1 }} onClick={() => onNavigate('privacy')}>
              How your data is handled →
            </Button>
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <>
      <SheetHeader
        sheet="A-100"
        label="Account"
        note={status === 'signedIn' ? 'Signed in' : 'Signed out'}
        title={['Account']}
        lede="Who you are signed in as, the state of your session, and your access to your projects."
      />
      <Section sx={{ py: { xs: 5, md: 8 } }}>
        <DemoNotice />
        {body}
      </Section>
    </>
  );
}
