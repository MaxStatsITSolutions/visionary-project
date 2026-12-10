import type { ReactNode } from 'react';
import { Box, FormHelperText, Typography } from '@mui/material';
import { colors } from '../../../theme/tokens';
import { srOnly } from '../../../components/common/srOnly';

export type Choice<T extends string> = { value: T; label: string; hint?: string; media?: ReactNode };

type ChoiceTilesProps<T extends string> = {
  name: string;
  legend: string;
  choices: readonly Choice<T>[];
  value: string;
  onChange: (value: T) => void;
  onBlur?: () => void;
  error?: string | false;
  /** Responsive grid-template-columns. */
  columns?: Record<string, string>;
};

/**
 * A radio group drawn as tiles. Real radio inputs underneath, so arrow keys,
 * labels and screen readers work as they do for any radio group.
 */
export function ChoiceTiles<T extends string>({ name, legend, choices, value, onChange, onBlur, error, columns }: ChoiceTilesProps<T>) {
  const errorId = `${name}-error`;
  return (
    <Box component="fieldset" sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
      <Typography component="legend" variant="overline" sx={{ p: 0, mb: 1.5, color: colors.inkSoft }}>
        {legend}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: columns ?? { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
        {choices.map((choice, index) => {
          const checked = value === choice.value;
          const id = `${name}-${choice.value || 'none'}`;
          return (
            <Box
              key={choice.value || 'none'}
              component="label"
              htmlFor={id}
              sx={{
                position: 'relative',
                display: 'grid',
                alignContent: 'start',
                gap: 0.75,
                p: 1.75,
                minHeight: 56,
                minWidth: 0,
                cursor: 'pointer',
                border: `1px solid ${checked ? colors.ink : colors.limestone}`,
                bgcolor: checked ? colors.white : 'transparent',
                boxShadow: checked ? `inset 0 0 0 1px ${colors.ink}` : 'none',
                transition: 'border-color 240ms var(--ease), background-color 240ms var(--ease)',
                '&:hover': { borderColor: colors.ink, bgcolor: colors.white },
                '&:has(input:focus-visible)': { outline: `2px solid ${colors.copper}`, outlineOffset: '3px' },
              }}
            >
              <Box
                component="input"
                type="radio"
                id={id}
                name={name}
                value={choice.value}
                checked={checked}
                onChange={() => onChange(choice.value)}
                onBlur={onBlur}
                aria-describedby={error ? errorId : undefined}
                aria-invalid={error ? true : undefined}
                sx={srOnly}
              />
              {choice.media}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Typography variant="overline" component="span" sx={{ color: checked ? colors.copperDeep : colors.inkSoft, lineHeight: 1.2 }}>
                  {String(index + 1).padStart(2, '0')}
                </Typography>
                <Box
                  aria-hidden
                  sx={{ width: 14, height: 14, border: `1px solid ${colors.ink}`, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}
                >
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: colors.ink, transform: checked ? 'scale(1)' : 'scale(0)', transition: 'transform 240ms var(--ease)' }} />
                </Box>
              </Box>
              <Typography component="span" sx={{ fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere' }}>
                {choice.label}
              </Typography>
              {choice.hint && (
                <Typography component="span" variant="body2" color="text.secondary" sx={{ lineHeight: 1.45 }}>
                  {choice.hint}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
      {error && (
        <FormHelperText id={errorId} error sx={{ mx: 0, mt: 1 }}>
          {error}
        </FormHelperText>
      )}
    </Box>
  );
}
