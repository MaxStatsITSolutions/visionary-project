/**
 * Camera presets for the 3D room model, in radians. Kept free of three.js so
 * the section's toolbar can use them before the model's chunk has loaded.
 */
export type ViewId = 'axonometric' | 'plan' | 'elevation';
export type CameraAngles = { az: number; el: number };

/** Just short of straight down, so the camera's "up" stays defined. */
export const EL_MAX = (89 * Math.PI) / 180;

export const VIEWS: { id: ViewId; label: string; az: number; el: number }[] = [
  { id: 'axonometric', label: 'Axonometric', az: Math.PI / 4, el: 0.6 },
  { id: 'plan', label: 'Plan', az: 0, el: EL_MAX },
  { id: 'elevation', label: 'Elevation', az: 0, el: 0 },
];

const TAU = Math.PI * 2;

/** `to`, moved by whole turns so that it is the nearest to `from` (no extra spins). */
export const nearestTurn = (from: number, to: number) => to + TAU * Math.round((from - to) / TAU);

/** The preset these angles show, if any. */
export function matchView({ az, el }: CameraAngles): ViewId | null {
  for (const view of VIEWS) {
    if (Math.abs(nearestTurn(view.az, az) - view.az) < 0.02 && Math.abs(el - view.el) < 0.02) return view.id;
  }
  return null;
}
