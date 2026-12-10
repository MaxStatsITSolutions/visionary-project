import type { MouseEvent } from 'react';
import { Box } from '@mui/material';
import { colors } from '../../theme/tokens';

/**
 * First focusable element on the page. Moves focus to the main content
 * without changing the URL hash (the hash is used for screen addresses).
 */
export function SkipLink({ targetId = 'main' }: { targetId?: string }) {
  const skip = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    event.preventDefault();
    target.focus();
  };
  return (
    <Box
      component="a"
      href={`#${targetId}`}
      onClick={skip}
      sx={{
        position: 'fixed',
        top: 12,
        left: 12,
        zIndex: 2000,
        px: 2.5,
        py: 1.5,
        borderRadius: 0,
        bgcolor: colors.ink,
        color: colors.canvas,
        textDecoration: 'none',
        fontWeight: 500,
        transform: 'translateY(-160%)',
        transition: 'transform 200ms',
        '&:focus': { transform: 'none' },
      }}
    >
      Skip to content
    </Box>
  );
}
