import { Box, ButtonBase, Typography } from '@mui/material';
import { colors } from '../../../theme/tokens';
import { steps } from '../constants';

type StepIndexProps = {
  active: number;
  /** Steps whose fields are complete. */
  done: boolean[];
  canOpen: (step: number) => boolean;
  onSelect: (step: number) => void;
};

/** The wizard's steps drawn as a drawing-set index (S-01 … S-04). */
export function StepIndex({ active, done, canOpen, onSelect }: StepIndexProps) {
  return (
    <Box component="nav" aria-label="Studio steps">
      <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0, pb: 1, borderBottom: `1px solid ${colors.ink}`, display: { xs: 'none', md: 'block' } }}>
        Sheet index
      </Typography>
      <Box
        component="ol"
        sx={{
          listStyle: 'none',
          p: 0,
          m: 0,
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(4, minmax(0, 1fr))', md: '1fr' },
          gap: { xs: 0.75, md: 0 },
        }}
      >
        {steps.map((step, index) => {
          const current = index === active;
          const status = current ? 'Current' : done[index] ? 'Done' : 'To do';
          return (
            <Box component="li" key={step.code} sx={{ minWidth: 0 }}>
              <ButtonBase
                type="button"
                onClick={() => onSelect(index)}
                disabled={!canOpen(index)}
                aria-current={current ? 'step' : undefined}
                aria-label={`${step.code} ${step.label}, ${status.toLowerCase()}`}
                sx={{
                  width: '100%',
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '52px 1fr auto' },
                  alignItems: 'center',
                  justifyItems: 'start',
                  gap: { xs: 0.25, md: 1 },
                  textAlign: 'left',
                  minHeight: 48,
                  px: { xs: 1, md: 0 },
                  py: { xs: 1, md: 1.75 },
                  borderTop: { xs: `2px solid ${current ? colors.ink : done[index] ? colors.sage : colors.limestone}`, md: 'none' },
                  borderBottom: { md: `1px solid ${colors.line}` },
                  color: current ? colors.ink : colors.inkSoft,
                  transition: 'color 240ms var(--ease)',
                  '&:hover:not(:disabled)': { color: colors.ink },
                  '&.Mui-disabled': { opacity: 0.55 },
                }}
              >
                <Typography variant="overline" component="span" sx={{ color: current ? colors.copperDeep : 'inherit', lineHeight: 1.2 }}>
                  {step.code}
                </Typography>
                <Typography component="span" sx={{ fontWeight: current ? 650 : 500, fontSize: { xs: '0.82rem', md: '1rem' }, overflowWrap: 'anywhere' }}>
                  {step.label}
                </Typography>
                <Typography variant="overline" component="span" aria-hidden sx={{ display: { xs: 'none', md: 'block' }, color: done[index] && !current ? colors.sage : 'inherit' }}>
                  {current ? '●' : done[index] ? '✓' : '○'}
                </Typography>
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
