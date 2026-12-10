import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { colors, layout } from '../../theme/tokens';
import { RevealText } from '../common/Reveal';
import { gridSx } from './grid';

type SheetHeaderProps = {
  /** Drawing-sheet number, e.g. "B-201". */
  sheet: string;
  /** Short sheet name shown next to the number, e.g. "Explore". */
  label: string;
  /** Title lines; together they are the screen's only h1. */
  title: ReactNode[];
  lede?: ReactNode;
  actions?: ReactNode;
  /** Right-hand annotation in the sheet's top rule. */
  note?: string;
  children?: ReactNode;
};

/**
 * Top of every inner screen, drawn like the head of a drawing sheet:
 * sheet number and annotation on a ruled line, a condensed title that
 * unmasks on arrival, the lede and actions on the right, and a dimension
 * line under the title.
 */
export function SheetHeader({ sheet, label, title, lede, actions, note, children }: SheetHeaderProps) {
  return (
    <Box
      component="header"
      className="vz-paper"
      sx={{ borderBottom: `1px solid ${colors.ink}`, pt: `${layout.headerHeight + 40}px`, pb: { xs: 5, md: 7 } }}
    >
      <Box sx={{ maxWidth: layout.maxWidth, mx: 'auto', px: { xs: `${layout.gutter.xs}px`, sm: `${layout.gutter.sm}px`, md: `${layout.gutter.md}px` } }}>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 1,
            pb: 1.25,
            mb: { xs: 4, md: 6 },
            borderBottom: `1px solid ${colors.ink}`,
          }}
        >
          <Typography variant="overline" component="p" sx={{ m: 0 }}>
            <Box component="span" sx={{ color: colors.copperDeep, mr: 1.5 }}>
              {sheet}
            </Box>
            {label}
          </Typography>
          {note && (
            <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0 }}>
              {note}
            </Typography>
          )}
        </Box>

        <Box sx={{ ...gridSx, rowGap: 4, alignItems: 'end' }}>
          <Box sx={{ gridColumn: { xs: '1 / -1', md: lede || actions ? '1 / span 8' : '1 / -1' }, minWidth: 0 }}>
            <RevealText
              component="h1"
              variant="h2"
              immediate
              lines={title}
              sx={{ overflowWrap: 'anywhere' }}
            />
            <Box aria-hidden sx={{ mt: 2.5, display: 'flex', alignItems: 'center', gap: 1, color: colors.inkSoft, maxWidth: 420 }}>
              <Box sx={{ width: '1px', height: 12, bgcolor: 'currentColor' }} />
              <Box className="vz-rule-in" sx={{ flex: 1, height: '1px', bgcolor: 'currentColor' }} />
              <Typography variant="overline" component="span" sx={{ lineHeight: 1 }}>
                {sheet}
              </Typography>
              <Box className="vz-rule-in" sx={{ flex: 1, height: '1px', bgcolor: 'currentColor' }} />
              <Box sx={{ width: '1px', height: 12, bgcolor: 'currentColor' }} />
            </Box>
          </Box>
          {(lede || actions) && (
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '9 / -1' }, display: 'grid', gap: 3, justifyItems: 'start', animation: 'vz-fade 900ms var(--ease) 250ms both' }}>
              {lede && (
                <Typography component="div" color="text.secondary" sx={{ fontSize: '1.02rem' }}>
                  {lede}
                </Typography>
              )}
              {actions && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{actions}</Box>}
            </Box>
          )}
        </Box>
        {children}
      </Box>
    </Box>
  );
}
