import { useEffect, useState } from 'react';
import { Box, Button, ButtonBase, Drawer, IconButton, Typography } from '@mui/material';
import type { Navigate, NavigableScreen, Screen } from '../../types/navigation';
import { colors, fonts, layout, motion, width } from '../../theme/tokens';
import { MotionToggle } from '../../motion/MotionToggle';
import { useAppSelector } from '../../store/hooks';
import { prefetchScreen } from '../../screens/loaders';

const NAV: { screen: NavigableScreen; label: string }[] = [
  { screen: 'explore', label: 'Explore' },
  { screen: 'how-it-works', label: 'How it works' },
  { screen: 'studio', label: 'Studio' },
];

type AppHeaderProps = {
  current: Screen;
  onNavigate: Navigate;
};

export function Wordmark({ onClick, tone = 'dark' }: { onClick?: () => void; tone?: 'dark' | 'light' }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-label="VISIONARY — home"
      sx={{
        minHeight: 44,
        fontFamily: fonts.display,
        fontVariationSettings: width(100),
        fontSize: '0.95rem',
        fontWeight: 700,
        letterSpacing: '0.32em',
        color: tone === 'dark' ? colors.ink : colors.canvas,
        gap: 1,
      }}
    >
      VISIONARY
      <Box component="span" aria-hidden sx={{ width: 8, height: 8, bgcolor: colors.copper }} />
    </ButtonBase>
  );
}

export function AppHeader({ current, onNavigate }: AppHeaderProps) {
  // Signed-in visitors also get their project register; "Sign in" becomes "Account" (Profile).
  const signedIn = useAppSelector((state) => state.auth.status === 'signedIn');
  const nav = signedIn ? [...NAV, { screen: 'projects' as const, label: 'My projects' }] : NAV;
  const account = signedIn ? { screen: 'profile' as const, label: 'Account' } : { screen: 'auth' as const, label: 'Sign in' };
  const projectOpen = current === 'project-details';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (screen: NavigableScreen) => {
    setOpen(false);
    onNavigate(screen);
  };

  return (
    <Box
      component="header"
      sx={{
        position: 'fixed',
        insetInline: 0,
        top: 0,
        zIndex: 1100,
        transition: `background-color ${motion.base}ms ${motion.ease}, box-shadow ${motion.base}ms ${motion.ease}`,
        bgcolor: scrolled ? 'rgba(244, 241, 234, 0.9)' : 'transparent',
        backdropFilter: scrolled ? 'blur(10px)' : 'none',
      }}
    >
      <Box
        sx={{
          maxWidth: layout.maxWidth,
          mx: 'auto',
          px: { xs: `${layout.gutter.xs}px`, sm: `${layout.gutter.sm}px`, md: `${layout.gutter.md}px` },
          height: layout.headerHeight,
          display: 'grid',
          // Medium screens: nav takes the free middle; wide screens: nav centred.
          gridTemplateColumns: { xs: '1fr auto', md: 'auto 1fr auto', lg: '1fr auto 1fr' },
          borderBottom: `1px solid ${colors.ink}`,
          alignItems: 'center',
        }}
      >
        <Box>
          <Wordmark onClick={() => go('home')} />
        </Box>

        <Box component="nav" aria-label="Primary" sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box component="ul" sx={{ display: 'flex', justifyContent: 'center', gap: 0.5, listStyle: 'none', m: 0, p: 0 }}>
            {nav.map((item) => {
              const active = current === item.screen || (item.screen === 'projects' && projectOpen);
              return (
                <li key={item.screen}>
                  <Button
                    variant="text"
                    color="inherit"
                    onClick={() => go(item.screen)}
                    onPointerEnter={() => prefetchScreen(item.screen)}
                    onFocus={() => prefetchScreen(item.screen)}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      position: 'relative',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        left: 14,
                        right: 14,
                        bottom: 10,
                        height: '1px',
                        bgcolor: 'currentColor',
                        transform: active ? 'scaleX(1)' : 'scaleX(0)',
                        transformOrigin: 'left',
                        transition: `transform ${motion.base}ms ${motion.ease}`,
                      },
                      '&:hover::after, &:focus-visible::after': { transform: 'scaleX(1)' },
                    }}
                  >
                    {item.label}
                  </Button>
                </li>
              );
            })}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
          <MotionToggle sx={{ display: { xs: 'none', md: 'inline-flex' } }} />
          <Button
            variant="text"
            color="inherit"
            onClick={() => go(account.screen)}
            onPointerEnter={() => prefetchScreen(account.screen)}
            aria-current={current === account.screen ? 'page' : undefined}
            sx={{ display: { xs: 'none', md: 'inline-flex' } }}
          >
            {account.label}
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={() => go('studio')}
            onPointerEnter={() => prefetchScreen('studio')}
            sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
          >
            <Box component="span" sx={{ display: { xs: 'inline', md: 'none', lg: 'inline' } }}>
              Start a project
            </Box>
            <Box component="span" sx={{ display: { xs: 'none', md: 'inline', lg: 'none' } }}>
              Start →
            </Box>
          </Button>
          <IconButton
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
            sx={{ display: { md: 'none' }, color: colors.ink }}
          >
            <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden>
              <path d="M0 1h24M8 11h16" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </IconButton>
        </Box>
      </Box>

      <Drawer
        id="mobile-menu"
        anchor="top"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { minHeight: '100dvh' } } }}
      >
        <Box sx={{ px: `${layout.gutter.xs}px`, height: layout.headerHeight, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark onClick={() => go('home')} />
          <IconButton aria-label="Close menu" onClick={() => setOpen(false)} sx={{ color: colors.ink }}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <path d="M1 1l16 16M17 1 1 17" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </IconButton>
        </Box>
        <Box component="nav" aria-label="Mobile" sx={{ px: `${layout.gutter.xs}px`, pt: 6, pb: 4, display: 'grid', gap: 1 }}>
          {[...nav, account].map((item, i) => (
            <ButtonBase
              key={item.screen}
              onClick={() => go(item.screen)}
              aria-current={current === item.screen ? 'page' : undefined}
              sx={{
                justifyContent: 'flex-start',
                gap: 2,
                py: 1,
                minHeight: 56,
                borderBottom: `1px solid ${colors.line}`,
                color: current === item.screen ? colors.copperDeep : colors.ink,
                animation: open ? `vz-fade 600ms var(--ease) ${120 + i * 60}ms both` : 'none',
              }}
            >
              <Typography variant="overline" color="text.secondary" sx={{ width: 28 }}>
                0{i + 1}
              </Typography>
              <Typography variant="h3" component="span">
                {item.label}
              </Typography>
            </ButtonBase>
          ))}
          <Button variant="contained" size="large" onClick={() => go('studio')} sx={{ mt: 4 }}>
            Start a project
          </Button>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1, mt: 1 }}>
            <MotionToggle />
            <Button variant="text" color="inherit" size="small" onClick={() => go('privacy')}>
              Privacy
            </Button>
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
}
