import { useEffect, useState, type ReactNode } from 'react';
import { Box } from '@mui/material';
import type { RoomCode, StyleCode } from '../../content/taxonomy';
import { styleById } from '../../content/styles';
import { colors } from '../../theme/tokens';

/**
 * A drawn interior study: a one-point perspective of a room, coloured with
 * the style's swatches and furnished for the room type. Used for Explore
 * concepts that have no photo, and as the fallback wherever an image fails.
 * Pure SVG, generated in the browser — not a photo and not AI output.
 */

type RoomStudyProps = {
  room: RoomCode;
  style: StyleCode;
  /** Accessible description; omit when the study is decorative. */
  label?: string;
  /** Draw the lines in when shown (instant with reduced motion). */
  animate?: boolean;
  /** Show the numbered markers for the concept's three design moves. */
  markers?: boolean;
};

const INK = colors.ink;
const stroke = { fill: 'none', stroke: INK, strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Outline that draws itself in (see .vz-draw in index.css). */
function L({ d, i = 0 }: { d: string; i?: number }) {
  return <path d={d} pathLength={1} className="vz-draw" style={{ ['--d' as string]: `${0.15 + i * 0.05}s` }} {...stroke} />;
}

/** Filled shape with an ink outline. */
function F({ d, fill, i = 0, opacity = 1 }: { d: string; fill: string; i?: number; opacity?: number }) {
  return (
    <g className="vz-study-fill" style={{ ['--d' as string]: `${0.5 + i * 0.05}s` }}>
      <path d={d} fill={fill} style={{ ['--o' as string]: opacity }} />
      <L d={d} i={i} />
    </g>
  );
}

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;

type Drawing = { back: ReactNode; front: ReactNode; markers: [number, number][] };

function windowFor(style: StyleCode, x: number, y: number, w: number, h: number, glass: string): ReactNode {
  if (style === 'mediterranean') {
    const r = w / 2;
    const d = `M${x} ${y + h}V${y + r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h}Z`;
    return <F d={d} fill={glass} />;
  }
  const bars =
    style === 'japandi'
      ? [1, 2, 3].map((k) => `M${x + (w * k) / 4} ${y}V${y + h}`).join('') + [1, 2].map((k) => `M${x} ${y + (h * k) / 3}H${x + w}`).join('')
      : `M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`;
  return (
    <>
      <F d={rect(x, y, w, h)} fill={glass} />
      <L d={bars} i={2} />
    </>
  );
}

function furnish(room: RoomCode, style: StyleCode, [wall, floor, soft, accent]: readonly string[]): Drawing {
  const glass = '#E9EEF0';
  switch (room) {
    case 'bedroom':
      return {
        back: windowFor(style, 168, 100, 60, 90, glass),
        front: (
          <>
            <F d={rect(232, 196, 136, 70)} fill={accent} opacity={0.85} i={1} />
            <F d={rect(214, 262, 172, 40)} fill={floor} i={2} />
            <F d={rect(220, 248, 160, 34)} fill={soft} i={3} />
            <F d="M234 236h52v16h-52z M314 236h52v16h-52z" fill={wall} i={4} />
            <F d={rect(176, 272, 30, 30)} fill={floor} i={5} />
            <F d={rect(394, 272, 30, 30)} fill={floor} i={5} />
            <L d="M191 70V214 M409 70V214" i={6} />
            <F d="M181 214h20l-4 14h-12z M399 214h20l-4 14h-12z" fill={wall} i={7} />
          </>
        ),
        markers: [[300, 228], [191, 222], [440, 160]],
      };
    case 'kitchen':
      return {
        back: (
          <>
            <F d={rect(150, 92, 150, 58)} fill={soft} i={1} />
            <L d="M200 92V150M250 92V150" i={2} />
            <F d={rect(150, 150, 300, 56)} fill={style === 'mediterranean' ? accent : colors.white} opacity={0.9} i={2} />
            <L d={[160, 170, 180, 190, 200].map((y) => `M150 ${y}H450`).join('') + [175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425].map((x) => `M${x} 150V206`).join('')} i={3} />
            {windowFor(style, 330, 92, 90, 50, glass)}
          </>
        ),
        front: (
          <>
            <F d={rect(150, 206, 300, 54)} fill={soft} i={3} />
            <L d="M150 212H450M200 212V260M250 212V260M300 212V260M350 212V260M400 212V260" i={4} />
            <F d={rect(214, 286, 172, 50)} fill={accent} opacity={0.9} i={5} />
            <F d={rect(206, 280, 188, 8)} fill={floor} i={6} />
            <L d="M250 70V232M350 70V232" i={7} />
            <F d="M240 232h20l-3 12h-14z M340 232h20l-3 12h-14z" fill={wall} i={8} />
          </>
        ),
        markers: [[300, 233], [300, 178], [300, 311]],
      };
    case 'bathroom':
      return {
        back: (
          <>
            <F d={rect(150, 168, 300, 92)} fill={soft} opacity={0.75} i={1} />
            <L d={[188, 208, 228, 248].map((y) => `M150 ${y}H450`).join('') + [180, 210, 240, 270, 300, 330, 360, 390, 420].map((x) => `M${x} 168V260`).join('')} i={2} />
            <F d="M372 108h56a8 8 0 0 1 8 8v52a8 8 0 0 1-8 8h-56a8 8 0 0 1-8-8v-52a8 8 0 0 1 8-8z" fill={glass} i={3} />
          </>
        ),
        front: (
          <>
            <F d={rect(360, 200, 80, 36)} fill={floor} i={4} />
            <F d="M372 200a28 8 0 0 0 56 0z" fill={colors.white} i={5} />
            <F d="M170 268h160c0 30-20 46-50 46h-60c-30 0-50-16-50-46z" fill={colors.white} i={6} />
            <L d="M180 268h140" i={7} />
            <F d={rect(352, 290, 34, 30)} fill={accent} opacity={0.85} i={8} />
          </>
        ),
        markers: [[300, 214], [400, 210], [250, 290]],
      };
    case 'home-office':
      return {
        back: (
          <>
            {windowFor(style, 232, 96, 110, 96, glass)}
            <F d={rect(380, 84, 64, 176)} fill={floor} opacity={0.9} i={2} />
            <L d="M380 128H444M380 172H444M380 216H444" i={3} />
            <F d="M386 104h8v24h-8z M396 110h8v18h-8z M406 100h10v28h-10z M390 150h12v22h-12z M404 156h8v16h-8z M388 196h10v20h-10z" fill={accent} i={4} />
          </>
        ),
        front: (
          <>
            <F d={rect(206, 232, 184, 10)} fill={floor} i={5} />
            <L d="M214 242V300M382 242V300" i={6} />
            <F d="M272 250h56v34h-56z" fill={accent} opacity={0.9} i={7} />
            <L d="M280 284V320M320 284V320M300 284V326" i={8} />
            <L d="M360 232l10-26l14 6" i={9} />
            <F d="M378 204l14 6l-6 10z" fill={style === 'mid-century' ? '#C2A14D' : wall} i={9} />
          </>
        ),
        markers: [[300, 237], [412, 150], [372, 214]],
      };
    case 'dining-room':
      return {
        back: (
          <>
            {style === 'industrial' && <L d={[90, 110, 130, 150, 170, 190, 210, 230, 250].map((y) => `M150 ${y}H450`).join('')} i={1} />}
            {windowFor(style, 330, 96, 80, 92, glass)}
            <F d={rect(162, 214, 104, 46)} fill={soft} i={2} />
            <L d="M196 214V260M230 214V260" i={3} />
          </>
        ),
        front: (
          <>
            <L d="M250 70V212M300 70V212M350 70V212" i={4} />
            <F d="M240 212h20l-4 12h-12z M290 212h20l-4 12h-12z M340 212h20l-4 12h-12z" fill={accent} i={5} />
            <F d="M214 248h30v40h-30z M356 248h30v40h-30z M262 244h30v38h-30z M308 244h30v38h-30z" fill={soft} i={6} />
            <F d={rect(196, 272, 208, 9)} fill={floor} i={7} />
            <L d="M206 281V328M394 281V328M216 281L206 328M384 281L394 328" i={8} />
          </>
        ),
        markers: [[300, 277], [300, 218], [214, 237]],
      };
    case 'living-room':
    default:
      return {
        back: windowFor(style, 300, 96, 100, 104, glass),
        front: (
          <>
            <F d={rect(196, 230, 208, 30)} fill={soft} i={3} />
            <F d={rect(186, 256, 228, 38)} fill={soft} i={4} />
            <F d="M186 252h18v46h-18z M396 252h18v46h-18z" fill={accent} opacity={0.85} i={5} />
            <F d={rect(250, 306, 100, 10)} fill={floor} i={6} />
            <L d="M258 316V332M342 316V332" i={7} />
            <L d="M446 312V186" i={8} />
            <F d="M430 186h32l-6-22h-20z" fill={wall} i={9} />
          </>
        ),
        markers: [[300, 262], [446, 176], [300, 311]],
      };
  }
}

function floorPattern(style: StyleCode): string {
  // Planks for timber floors, a tile grid for stone and terracotta.
  if (style === 'mediterranean' || style === 'wabi-sabi') {
    const rays = [-3, -2, -1, 0, 1, 2, 3].map((k) => `M${300 + k * 50} 260L${300 + k * 100} 400`).join('');
    const rows = [285, 320, 360].map((y) => {
      const t = (y - 260) / 140;
      return `M${150 - 150 * t} ${y}H${450 + 150 * t}`;
    });
    return rays + rows.join('');
  }
  if (style === 'industrial') return '';
  return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => `M${300 + k * 37.5} 260L${300 + k * 75} 400`).join('');
}

export function RoomStudy({ room, style, label, animate = false, markers = false }: RoomStudyProps) {
  const sw = styleById(style).swatches;
  const [wall, floor] = sw;
  const drawing = furnish(room, style, sw);
  const [playing, setPlaying] = useState(!animate);

  useEffect(() => {
    if (!animate) return;
    const id = requestAnimationFrame(() => setPlaying(true));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  return (
    <Box
      component="svg"
      viewBox="0 0 600 400"
      preserveAspectRatio="xMidYMid slice"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={playing ? 'is-playing' : undefined}
      sx={{
        width: '100%',
        height: '100%',
        display: 'block',
        bgcolor: colors.canvas,
        '& .vz-study-fill > path:first-of-type': { opacity: 0, transition: 'opacity 700ms var(--ease) var(--d, 0s)' },
        '&.is-playing .vz-study-fill > path:first-of-type': { opacity: 'var(--o, 1)' },
      }}
    >
      {/* Room shell: ceiling, side walls, floor, back wall. */}
      <path d="M0 0H600L450 70H150Z" fill={colors.canvas} />
      <path d="M0 0L150 70V260L0 400Z" fill={wall} />
      <path d="M0 0L150 70V260L0 400Z" fill={INK} opacity={0.07} />
      <path d="M600 0L450 70V260L600 400Z" fill={wall} />
      <path d="M600 0L450 70V260L600 400Z" fill={INK} opacity={0.12} />
      <path d="M150 260H450L600 400H0Z" fill={floor} />
      <path d="M150 70H450V260H150Z" fill={wall} />
      <g opacity={0.35}>
        <path d={floorPattern(style)} {...stroke} strokeWidth={1} />
      </g>
      <L d="M0 0L150 70M600 0L450 70M0 400L150 260M600 400L450 260M150 70H450V260H150Z" />
      {drawing.back}
      {drawing.front}
      {/* Dimension line across the back wall. */}
      <g opacity={0.8}>
        <L d="M150 46H450M150 40V52M450 40V52" i={10} />
        <rect x="276" y="38" width="48" height="16" fill={colors.canvas} />
        <text x="300" y="50" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="11" fill={INK}>
          4 200
        </text>
      </g>
      {markers &&
        drawing.markers.map(([x, y], index) => (
          <g key={index} className="vz-study-fill" style={{ ['--d' as string]: `${1 + index * 0.15}s` }}>
            <circle cx={x} cy={y} r={11} fill={colors.ink} />
            <text x={x} y={y + 4} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="11" fill={colors.canvas}>
              {index + 1}
            </text>
          </g>
        ))}
    </Box>
  );
}
