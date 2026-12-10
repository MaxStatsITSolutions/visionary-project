import { Component, Suspense, lazy, useId, useState, type ReactNode } from 'react';
import { Box, ButtonBase, Typography, type SxProps, type Theme } from '@mui/material';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import { Section } from '../../components/layout/Section';
import { gridSx } from '../../components/layout/grid';
import { interiorStyles, styleById } from '../../content/styles';
import type { StyleCode } from '../../content/taxonomy';
import { useInView } from '../../hooks/useInView';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { isMotionReduced } from '../../motion/preference';
import { colors } from '../../theme/tokens';
import { ExplodedDrawing } from './ExplodedDrawing';
import { LAYERS, type LayerId } from './layers';
import { VIEWS, matchView, nearestTurn, type CameraAngles } from './views';

// three.js and React Three Fiber load only when the model is about to be seen.
const RoomCanvas = lazy(() => import('./RoomCanvas'));

/** True when this browser can create a WebGL context (the context is released at once). */
function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** If the model's code fails to load or WebGL fails to start, show the drawing instead. */
class ModelBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const toolSx = (pressed = false): SxProps<Theme> => ({
  flexShrink: 0,
  minHeight: 44,
  minWidth: 44,
  px: 1.5,
  border: `1px solid ${pressed ? colors.ink : colors.limestone}`,
  bgcolor: pressed ? colors.ink : 'transparent',
  color: pressed ? colors.canvas : colors.ink,
  fontSize: '0.84rem',
  fontWeight: 500,
  transition: 'background-color 240ms var(--ease), color 240ms var(--ease), border-color 240ms var(--ease)',
  '&:hover': { borderColor: colors.ink },
});

type Mode = 'model' | 'drawing';

/** "The room, in layers": the sample room taken apart, as a 3D model or as a drawing. */
export default function RoomModelSection() {
  const [style, setStyle] = useState<StyleCode>('japandi');
  const [visible, setVisible] = useState<Record<LayerId, boolean>>({ structure: true, surfaces: true, furniture: true, light: true });
  const [webgl] = useState(hasWebGL);
  // Reduced motion opens on the still drawing; the model stays one click away.
  const [mode, setMode] = useState<Mode>(() => (webgl && !isMotionReduced() ? 'model' : 'drawing'));
  const [note, setNote] = useState<string | null>(webgl ? null : 'This browser does not offer WebGL, so the room is shown as a drawing.');
  const [camera, setCamera] = useState<CameraAngles>({ az: Math.PI / 4, el: 0.6 });
  const [exploded, setExploded] = useState(true);
  const reduced = usePrefersReducedMotion();
  const { ref: frameRef, inView: near } = useInView<HTMLDivElement>({ threshold: 0, rootMargin: '320px 0px' });
  const captionId = useId();

  const activeView = matchView(camera);
  const styleName = styleById(style).name;
  const shownLayers = LAYERS.filter((layer) => visible[layer.id]).map((layer) => layer.label.toLowerCase());
  const modelLabel =
    `Three-dimensional model of the sample room in the ${styleName} direction, ${exploded ? 'exploded into its layers' : 'assembled'}, ` +
    `${activeView ? `${VIEWS.find((view) => view.id === activeView)?.label.toLowerCase()} view` : 'turned by hand'}. ` +
    `Layers shown: ${shownLayers.length ? shownLayers.join(', ') : 'none'}.`;

  const fallBack = (message: string) => {
    setMode('drawing');
    setNote(message);
  };

  const drawing = (
    <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', p: { xs: 1, md: 3 } }}>
      <ExplodedDrawing style={style} visible={visible} />
    </Box>
  );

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

        <Box sx={{ gridColumn: { xs: '1 / -1', md: '6 / -1' }, minWidth: 0, display: 'grid', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant="overline" component="p" sx={{ m: 0, color: 'text.secondary' }}>
              {mode === 'model' ? 'Viewport · 3D model' : 'Sheet · exploded axonometric'}
            </Typography>
            {webgl && (
              <Box role="group" aria-label="Show the room as" sx={{ display: 'flex', gap: 0.75 }}>
                <ButtonBase aria-pressed={mode === 'model'} onClick={() => setMode('model')} sx={toolSx(mode === 'model')}>
                  3D model
                </ButtonBase>
                <ButtonBase aria-pressed={mode === 'drawing'} onClick={() => setMode('drawing')} sx={toolSx(mode === 'drawing')}>
                  Drawing
                </ButtonBase>
              </Box>
            )}
          </Box>

          <Box
            ref={frameRef}
            {...(mode === 'model' ? { role: 'img', 'aria-label': modelLabel } : {})}
            aria-describedby={captionId}
            sx={{
              position: 'relative',
              width: '100%',
              aspectRatio: { xs: '4 / 5', sm: '5 / 4' },
              border: `1px solid ${colors.line}`,
              backgroundImage: `linear-gradient(${colors.line} 1px, transparent 1px), linear-gradient(90deg, ${colors.line} 1px, transparent 1px)`,
              backgroundSize: '32px 32px',
              backgroundPosition: '-1px -1px',
              overflow: 'hidden',
            }}
          >
            {mode === 'model' && near ? (
              <ModelBoundary fallback={drawing} onError={() => fallBack('The 3D model could not start on this device, so the room is shown as a drawing.')}>
                <Suspense fallback={drawing}>
                  <RoomCanvas
                    style={style}
                    visible={visible}
                    camera={camera}
                    exploded={exploded}
                    reduced={reduced}
                    onCameraChange={setCamera}
                    onLost={() => fallBack('The browser stopped the 3D model, so the room is shown as a drawing.')}
                  />
                </Suspense>
              </ModelBoundary>
            ) : (
              drawing
            )}
          </Box>

          {mode === 'model' && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between' }}>
              <Box role="group" aria-label="Camera view" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {VIEWS.map((view) => (
                  <ButtonBase
                    key={view.id}
                    aria-pressed={activeView === view.id}
                    onClick={() => setCamera((current) => ({ az: nearestTurn(current.az, view.az), el: view.el }))}
                    sx={toolSx(activeView === view.id)}
                  >
                    {view.label}
                  </ButtonBase>
                ))}
              </Box>
              <Box sx={{ display: 'flex', gap: 0.75 }}>
                <ButtonBase aria-label="Turn the model left" onClick={() => setCamera((current) => ({ ...current, az: current.az + Math.PI / 4 }))} sx={toolSx()}>
                  <RotateLeftIcon fontSize="small" />
                </ButtonBase>
                <ButtonBase aria-label="Turn the model right" onClick={() => setCamera((current) => ({ ...current, az: current.az - Math.PI / 4 }))} sx={toolSx()}>
                  <RotateRightIcon fontSize="small" />
                </ButtonBase>
                <ButtonBase aria-pressed={exploded} onClick={() => setExploded((value) => !value)} sx={toolSx(exploded)}>
                  Exploded
                </ButtonBase>
              </Box>
            </Box>
          )}

          <Typography id={captionId} variant="caption" component="p" sx={{ m: 0, fontFamily: '"IBM Plex Mono", ui-monospace, monospace', color: 'text.secondary' }}>
            {mode === 'model'
              ? 'Drag to turn, or use the buttons. Interior 4.2 × 3.4 m, walls cut at 1.35 m. A demonstration model of the sample room, not of your room.'
              : 'Exploded axonometric of the sample room. A demonstration drawing, not of your room.'}
          </Typography>
          {note && (
            <Typography role="status" variant="body2" sx={{ m: 0, color: colors.copperDeep }}>
              {note}
            </Typography>
          )}
        </Box>
      </Box>
    </Section>
  );
}
