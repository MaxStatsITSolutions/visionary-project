import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Form, Formik } from 'formik';
import { Alert, Box, Button, CircularProgress, TextField, Typography } from '@mui/material';
import { rememberReturnTo, sendMagicLink, signOut } from '../features/auth/authService';
import { noticesCleared } from '../features/auth/authSlice';
import { startupAuthCallback } from '../features/navigation/routes';
import { isDemoMode, isSupabaseConfigured } from '../lib/supabase';
import { DemoNotice } from '../features/demo/DemoNotice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';
import { colors } from '../theme/tokens';
import type { Navigate } from '../types/navigation';

// The developer connection check exists only in `npm run dev`; production
// builds drop it (import.meta.env.DEV is replaced by false at build time).
const ConnectionCheckPanel = import.meta.env.DEV ? lazy(() => import('../features/devtools/ConnectionCheckPanel')) : null;

type EmailFormValues = { email: string };

// Simple format check. Supabase does the real check when it sends the email.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Supabase allows one sign-in email per address per minute by default. */
const RESEND_SECONDS = 60;

function validate(values: EmailFormValues) {
  const errors: Partial<Record<keyof EmailFormValues, string>> = {};
  const email = values.email.trim();
  if (!email) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'This does not look like an email address.';
  return errors;
}

/** A panel drawn like a form sheet: a mono caption strip over a ruled box. */
function FormSheet({ code, caption, children }: { code: string; caption: string; children: ReactNode }) {
  return (
    <Box sx={{ border: `1px solid ${colors.ink}`, bgcolor: colors.white }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 2,
          px: 2,
          py: 1,
          borderBottom: `1px solid ${colors.ink}`,
          bgcolor: colors.canvas,
        }}
      >
        <Typography variant="overline" component="p" sx={{ m: 0 }}>
          {caption}
        </Typography>
        <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copperDeep }}>
          {code}
        </Typography>
      </Box>
      <Box sx={{ p: { xs: 2.5, sm: 4 } }}>{children}</Box>
    </Box>
  );
}

function useCountdown(from: number | null) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (from === null) return;
    const tick = () => setLeft(Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - from) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [from]);
  return left;
}

const NOTES = [
  { n: '01', title: 'Enter your email', text: 'No password to remember. The same link signs you in or creates your account.' },
  { n: '02', title: 'Open the link', text: 'Open it in this browser. It works once and expires after a short time; check your spam folder if it does not arrive.' },
  { n: '03', title: 'Back to your work', text: 'You return signed in. Your projects and room photos stay private to your account.' },
];

export function AuthScreen({ onNavigate }: { onNavigate: Navigate }) {
  const dispatch = useAppDispatch();
  const { status, user, linkError, unavailable } = useAppSelector((state) => state.auth);
  const returnTo = useAppSelector((state) => state.navigation.intent?.returnTo ?? null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const cooldown = useCountdown(sentAt);

  async function send(email: string) {
    rememberReturnTo(returnTo ?? 'projects');
    await sendMagicLink(email);
    dispatch(noticesCleared());
    // Demo mode signs in straight away; the auth listener moves on from here.
    if (isDemoMode) return;
    setSentTo(email);
    setSentAt(Date.now());
  }

  async function resend() {
    if (!sentTo) return;
    setResending(true);
    setResendError(null);
    try {
      await send(sentTo);
    } catch (err) {
      setResendError(err instanceof Error ? err.message : 'We could not send the link. Please try again.');
    } finally {
      setResending(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut(); // the auth listener sets Redux to signedOut
      setSentTo(null);
    } catch (err) {
      setSignOutError(err instanceof Error ? err.message : 'We could not sign you out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }

  const returning = status === 'loading' && startupAuthCallback === 'session';

  let panel: ReactNode;
  if (status === 'loading') {
    panel = (
      <Box role="status" aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2 }}>
        <CircularProgress size={22} thickness={3} sx={{ color: colors.copper }} aria-hidden />
        <Typography>{returning ? 'Signing you in…' : 'Checking whether you are signed in…'}</Typography>
      </Box>
    );
  } else if (status === 'signedIn' && user) {
    panel = (
      <Box sx={{ display: 'grid', gap: 2.5, justifyItems: 'start' }}>
        <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0 }}>
          Signed in as
        </Typography>
        <Typography variant="h4" component="p" sx={{ overflowWrap: 'anywhere', textTransform: 'none' }}>
          {user.email ?? 'your account'}
        </Typography>
        {signOutError && (
          <Alert severity="error" sx={{ width: '100%' }}>
            {signOutError}
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button variant="contained" onClick={() => onNavigate('projects')}>
            Open my projects
          </Button>
          <Button variant="outlined" onClick={() => onNavigate('profile')}>
            Account
          </Button>
          <Button variant="text" color="inherit" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </Box>
      </Box>
    );
  } else if (sentTo) {
    panel = (
      <Box sx={{ display: 'grid', gap: 2.5, justifyItems: 'start' }}>
        <Box role="status" aria-live="polite">
          <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copperDeep }}>
            Link sent
          </Typography>
          <Typography variant="h4" component="p" sx={{ textTransform: 'none', mt: 1 }}>
            Check your inbox.
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1.5, overflowWrap: 'anywhere' }}>
            We sent a sign-in link to <strong>{sentTo}</strong>. Open it in this browser to continue.
          </Typography>
        </Box>
        {resendError && (
          <Alert severity="error" sx={{ width: '100%' }}>
            {resendError}
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button variant="outlined" onClick={resend} disabled={resending || cooldown > 0}>
            {resending ? 'Sending…' : cooldown > 0 ? `Send again in ${cooldown}s` : 'Send the link again'}
          </Button>
          <Button
            variant="text"
            color="inherit"
            onClick={() => {
              setSentTo(null);
              setResendError(null);
            }}
          >
            Use a different email
          </Button>
        </Box>
      </Box>
    );
  } else {
    panel = (
      <Box sx={{ display: 'grid', gap: 2.5 }}>
        {linkError && (
          <Alert severity="warning" onClose={() => dispatch(noticesCleared())}>
            {linkError}
          </Alert>
        )}
        <DemoNotice extra="Enter any email address to sign in to a demo account; use a second address to show that accounts are kept apart." />
        {isSupabaseConfigured && unavailable && (
          <Alert severity="warning">We could not reach the sign-in service just now. You can still request a link below.</Alert>
        )}
        <Formik<EmailFormValues>
          initialValues={{ email: '' }}
          validate={validate}
          onSubmit={async (values, helpers) => {
            helpers.setStatus(null);
            try {
              await send(values.email.trim());
            } catch (err) {
              helpers.setStatus(err instanceof Error ? err.message : 'We could not send the link. Please try again.');
            }
          }}
        >
          {({ values, errors, touched, handleChange, handleBlur, isSubmitting, status: submitError }) => (
            <Form noValidate aria-describedby="auth-form-note">
              <Box sx={{ display: 'grid', gap: 2 }}>
                {submitError && (
                  <Alert severity="error" role="alert">
                    {submitError}
                  </Alert>
                )}
                <TextField
                  name="email"
                  type="email"
                  label="Email address"
                  autoComplete="email"
                  inputMode="email"
                  fullWidth
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={Boolean(touched.email && errors.email)}
                  helperText={(touched.email && errors.email) || ' '}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={isSubmitting}
                  startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" aria-hidden /> : undefined}
                  sx={{ justifySelf: 'start' }}
                >
                  {isDemoMode ? (isSubmitting ? 'Signing in…' : 'Sign in (demo)') : isSubmitting ? 'Sending…' : 'Send sign-in link'}
                </Button>
                <Typography id="auth-form-note" variant="body2" color="text.secondary">
                  {isDemoMode
                    ? 'Demo mode: no email is sent and no real account is created.'
                    : 'New here? The same link creates your account. We only use your email to sign you in.'}
                </Typography>
              </Box>
            </Form>
          )}
        </Formik>
      </Box>
    );
  }

  return (
    <>
      <SheetHeader
        sheet="A-001"
        label="Account access"
        note="Email link · no password"
        title={['Sign in', 'to your studio']}
        lede={
          returnTo === 'studio'
            ? 'Sign in to save your Studio project. Your draft stays in this browser while you open the email.'
            : 'Your projects and room photos are private. Sign in with a one-time link sent to your email.'
        }
      />
      <Section sx={{ py: { xs: 6, md: 10 } }}>
        <Box sx={{ ...gridSx, rowGap: 6 }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 7' }, minWidth: 0 }}>
            <FormSheet code="A-001.1" caption={status === 'signedIn' ? 'Session' : 'Email link'}>
              {panel}
            </FormSheet>
            {ConnectionCheckPanel && (
              <Suspense fallback={null}>
                <ConnectionCheckPanel />
              </Suspense>
            )}
          </Box>
          <Box component="aside" aria-label="How signing in works" sx={{ gridColumn: { xs: '1 / -1', md: '9 / -1' } }}>
            <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0, pb: 1, borderBottom: `1px solid ${colors.ink}` }}>
              Notes
            </Typography>
            <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
              {NOTES.map((note) => (
                <Box component="li" key={note.n} sx={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: 1, py: 2.5, borderBottom: `1px solid ${colors.line}` }}>
                  <Typography variant="overline" sx={{ color: colors.copperDeep }}>
                    {note.n}
                  </Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{note.title}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {note.text}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
            <Button variant="text" color="inherit" onClick={() => onNavigate('privacy')} sx={{ mt: 2, px: 0 }}>
              How we handle your data →
            </Button>
          </Box>
        </Box>
      </Section>
    </>
  );
}
