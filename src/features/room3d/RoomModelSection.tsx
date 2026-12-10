import { useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { Section } from '../../components/layout/Section';
import { gridSx } from '../../components/layout/grid';
import { interiorStyles } from '../../content/styles';
import type { StyleCode } from '../../content/taxonomy';
import { colors } from '../../theme/tokens';
import { ExplodedDrawing } from './ExplodedDrawing';
import { LAYERS, type LayerId } from './layers';

/** "The room, in layers": the sample room taken apart into its layers. */
export default function RoomModelSection() {
  const [style, setStyle] = useState<StyleCode>('japandi');
  const [visible, setVisible] = useState<Record<LayerId, boolean>>({ structure: true, surfaces: true, furniture: true, light: true });

  return (
    <Section labelledBy="layers-title" sx={{ py: { xs: 8, md: 13 }, borderTop: `1px solid ${colors.line}` }}>
      <Box sx={{ ...gridSx, rowGap: 4, alignItems: 'start' }}>
        <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 4' }, display: 'grid', gap: 2.5 }}>
          <Typography variant="overline" component="p" sx={{ m: 0, color: colors.copperDeep }}>
            Model · the sample room
          </Typography>
          <Typography id="layers-title" variant="h3" component="h2">
            The room, in layers
          </Typography>
          <Typography color="text.secondary">
            A direction is more than a picture: it is structure, surfaces, furniture and light. Switch layers on and off and change the direction to see what
            each one contributes.
          </Typography>
          <Box role="group" aria-label="Layers" sx={{ display: 'grid', borderTop: `1px solid ${colors.ink}` }}>
            {LAYERS.map((layer, i) => (
              <ButtonBase
                key={layer.id}
                role="switch"
                aria-checked={visible[layer.id]}
                onClick={() => setVisible((v) => ({ ...v, [layer.id]: !v[layer.id] }))}
                sx={{ justifyContent: 'space-between', gap: 2, py: 1.25, minHeight: 48, textAlign: 'left', borderBottom: `1px solid ${colors.line}` }}
              >
                <Box>
                  <Typography component="span" variant="overline" sx={{ color: colors.copperDeep, mr: 1.5 }}>
                    {String(LAYERS.length - i).padStart(2, '0')}
                  </Typography>
                  <Typography component="span" sx={{ fontWeight: 600 }}>
                    {layer.label}
                  </Typography>
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
                    {layer.note}
                  </Typography>
                </Box>
                <Box
                  aria-hidden
                  sx={{
                    width: 36,
                    height: 20,
                    flexShrink: 0,
                    border: `1px solid ${colors.ink}`,
                    borderRadius: 10,
                    position: 'relative',
                    bgcolor: visible[layer.id] ? colors.ink : 'transparent',
                    transition: 'background-color 240ms var(--ease)',
                    '&::after': {
                      content: '""',
                      position: 'absolute',
                      top: 3,
                      left: visible[layer.id] ? 19 : 3,
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      bgcolor: visible[layer.id] ? colors.canvas : colors.ink,
                      transition: 'left 240ms var(--ease)',
                    },
                  }}
                />
              </ButtonBase>
            ))}
          </Box>
          <Box role="radiogroup" aria-label="Direction" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
            {interiorStyles.map((s) => (
              <ButtonBase
                key={s.id}
                role="radio"
                aria-checked={style === s.id}
                aria-label={s.name}
                title={s.name}
                onClick={() => setStyle(s.id)}
                sx={{ width: 44, height: 44, border: `1px solid ${style === s.id ? colors.ink : colors.limestone}`, p: '5px' }}
              >
                <Box sx={{ width: '100%', height: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                  {s.swatches.map((c) => (
                    <Box key={c} sx={{ bgcolor: c }} />
                  ))}
                </Box>
              </ButtonBase>
            ))}
          </Box>
        </Box>
        <Box sx={{ gridColumn: { xs: '1 / -1', md: '6 / -1' }, minWidth: 0 }}>
          <ExplodedDrawing style={style} visible={visible} />
        </Box>
      </Box>
    </Section>
  );
}
