import { Box } from '@mui/material';
import { colors } from '../../theme/tokens';
import { useInView } from '../../hooks/useInView';
import type { StyleCode } from '../../content/taxonomy';
import { styleById } from '../../content/styles';

import { LAYERS, type LayerId } from './layers';

// Isometric projection of a point (x right, y depth, z up) on a 600 × 460 sheet.
const iso = (x: number, y: number, z: number) => [300 + (x - y) * 0.866, 300 + (x + y) * 0.5 - z] as const;
const poly = (pts: (readonly [number, number])[]) => `M${pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}Z`;
const plate = (z: number, w = 220, d = 160) => poly([iso(-w / 2, -d / 2, z), iso(w / 2, -d / 2, z), iso(w / 2, d / 2, z), iso(-w / 2, d / 2, z)]);

/**
 * Static exploded axonometric of the sample room: four layers stacked with
 * gaps, drawn in SVG. It shows while the 3D model loads, when WebGL is
 * unavailable or fails, and by default when motion is reduced.
 */
export function ExplodedDrawing({ style, visible }: { style: StyleCode; visible: Record<LayerId, boolean> }) {
  const { ref, inView } = useInView<SVGSVGElement>({ threshold: 0.3 });
  const [wall, floor, soft, accent] = styleById(style).swatches;
  const zOf: Record<LayerId, number> = { structure: -40, surfaces: 40, furniture: 120, light: 200 };

  return (
    <Box
      component="svg"
      ref={ref}
      viewBox="0 0 600 460"
      role="img"
      aria-label="Exploded axonometric drawing of the sample room in four layers: structure, surfaces, furniture and light."
      className={inView ? 'is-playing' : undefined}
      sx={{ width: '100%', height: 'auto', display: 'block', '& text': { fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, fill: colors.inkSoft } }}
    >
      {LAYERS.slice()
        .reverse()
        .map((layer, i) => {
          const z = zOf[layer.id];
          if (!visible[layer.id]) return null;
          const [lx, ly] = iso(110, -80, z);
          return (
            <g key={layer.id} style={{ animation: `vz-fade 900ms var(--ease) ${i * 120}ms both` }}>
              {layer.id === 'structure' && (
                <>
                  <path d={plate(z)} fill={colors.limestone} stroke={colors.ink} strokeWidth={1.2} />
                  <path d={poly([iso(-110, -80, z), iso(110, -80, z), iso(110, -80, z + 70), iso(-110, -80, z + 70)])} fill="none" stroke={colors.ink} strokeWidth={1.2} />
                  <path d={poly([iso(-110, -80, z), iso(-110, 80, z), iso(-110, 80, z + 70), iso(-110, -80, z + 70)])} fill="none" stroke={colors.ink} strokeWidth={1.2} />
                  <path d={poly([iso(10, -80, z + 18), iso(70, -80, z + 18), iso(70, -80, z + 58), iso(10, -80, z + 58)])} fill={colors.canvas} stroke={colors.ink} />
                </>
              )}
              {layer.id === 'surfaces' && (
                <>
                  <path d={plate(z)} fill={floor} stroke={colors.ink} strokeWidth={1.2} />
                  <path d={poly([iso(-110, -80, z), iso(110, -80, z), iso(110, -80, z + 70), iso(-110, -80, z + 70)])} fill={wall} stroke={colors.ink} strokeWidth={1.2} opacity={0.95} />
                </>
              )}
              {layer.id === 'furniture' && (
                <>
                  <path d={plate(z, 220, 160)} fill="none" stroke={colors.ink} strokeDasharray="4 4" opacity={0.5} />
                  <path d={poly([iso(-70, -50, z), iso(40, -50, z), iso(40, -20, z), iso(-70, -20, z)])} fill={soft} stroke={colors.ink} />
                  <path d={poly([iso(-70, -50, z), iso(40, -50, z), iso(40, -50, z + 22), iso(-70, -50, z + 22)])} fill={soft} stroke={colors.ink} />
                  <path d={poly([iso(-40, 10, z + 8), iso(20, 10, z + 8), iso(20, 40, z + 8), iso(-40, 40, z + 8)])} fill={accent} stroke={colors.ink} />
                  <path d={poly([iso(-80, 0, z), iso(50, 0, z), iso(50, 60, z), iso(-80, 60, z)])} fill="none" stroke={colors.ink} opacity={0.5} />
                </>
              )}
              {layer.id === 'light' && (
                <>
                  <path d={plate(z)} fill="none" stroke={colors.ink} strokeDasharray="4 4" opacity={0.4} />
                  <circle cx={iso(-10, 20, z)[0]} cy={iso(-10, 20, z)[1]} r={12} fill={colors.copper} opacity={0.9} />
                  <path d={`M${iso(-10, 20, z)[0]} ${iso(-10, 20, z)[1] + 12}L${iso(-10, 20, z)[0] - 40} ${iso(-10, 20, z)[1] + 70}M${iso(-10, 20, z)[0]} ${iso(-10, 20, z)[1] + 12}L${iso(-10, 20, z)[0] + 40} ${iso(-10, 20, z)[1] + 70}`} stroke={colors.copper} strokeDasharray="3 4" />
                </>
              )}
              <path d={`M${lx} ${ly}h40`} stroke={colors.inkSoft} />
              <text x={lx + 46} y={ly + 4}>
                {String(LAYERS.length - LAYERS.findIndex((l) => l.id === layer.id)).padStart(2, '0')} {layer.label.toUpperCase()}
              </text>
            </g>
          );
        })}
    </Box>
  );
}
