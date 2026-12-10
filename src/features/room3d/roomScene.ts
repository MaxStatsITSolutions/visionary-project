import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  type Material,
} from 'three';
import { colors } from '../../theme/tokens';
import type { LayerId } from './layers';

/**
 * The sample room as a cutaway model, in metres: interior 4.2 × 3.4 m, walls
 * cut at 1.35 m like a cutaway axonometric, so you can see in. Built once
 * with plain three.js objects; the canvas only moves layers and recolours.
 */
const W = 4.2;
const D = 3.4;
const H = 1.35;
const T = 0.14;
const SLAB = 0.2;
const WIN = { x0: 0.25, x1: 1.45, y0: 0.42, y1: 1.15 };

/** Vertical gap between layers when the model is fully exploded. */
export const GAP = 1.65;

/** Bottom to top: the order of the layers in the stack. */
export const STACK: LayerId[] = ['structure', 'surfaces', 'furniture', 'light'];

/** Each layer's height range (local), for fitting the camera. */
export const LAYER_EXTENT: Record<LayerId, readonly [number, number]> = {
  structure: [-SLAB, H],
  surfaces: [0, H],
  furniture: [0, 1.1],
  light: [0, H],
};

/** Where each layer's label points, as a height above the layer's base. */
export const LABEL_HEIGHT: Record<LayerId, number> = { structure: 0, surfaces: 0.03, furniture: 0, light: H };

/** Plan extent of the whole model, dimension lines included. */
export const BOUNDS = { x0: -W / 2 - T, x1: W / 2 + 0.6, z0: -D / 2 - T, z1: D / 2 + 0.6 };

/** Dimension lines in front of and beside the slab, with their figures (structure layer coordinates). */
const DIM_Z = D / 2 + 0.42;
const DIM_X = W / 2 + 0.42;
export const DIMENSIONS = [
  { text: '4 200', at: [0, 0, DIM_Z], along: 'x' },
  { text: '3 400', at: [DIM_X, 0, 0], along: 'z' },
] as const;

/** Corners of the room's footprint: the label anchors pick the right-most one on screen. */
export const FOOTPRINT: readonly (readonly [number, number])[] = [
  [-W / 2, -D / 2],
  [W / 2, -D / 2],
  [W / 2, D / 2],
  [-W / 2, D / 2],
];

export type Swatches = readonly [string, string, string, string];
export type Tint = 'wall' | 'floor' | 'soft' | 'accent' | 'wood' | 'rug';
export const TINTS: Tint[] = ['wall', 'floor', 'soft', 'accent', 'wood', 'rug'];

/** The colours a direction gives each tinted material (wall, floor, upholstery, accent, timber, rug). */
export function tintsFor(swatches: Swatches): Record<Tint, Color> {
  const wall = new Color(swatches[0]);
  const floor = new Color(swatches[1]);
  const accent = new Color(swatches[3]);
  return {
    wall,
    floor,
    soft: new Color(swatches[2]),
    accent,
    wood: floor.clone().multiplyScalar(0.62),
    rug: wall.clone().lerp(accent, 0.35),
  };
}

export type RoomScene = {
  root: Group;
  layers: Record<LayerId, Group>;
  tinted: Record<Tint, MeshLambertMaterial>;
  dispose: () => void;
};

export function buildRoom(swatches: Swatches): RoomScene {
  const owned: { dispose: () => void }[] = [];
  const own = <T extends { dispose: () => void }>(item: T) => {
    owned.push(item);
    return item;
  };

  const ink = own(new LineBasicMaterial({ color: colors.ink }));
  const inkSoft = own(new LineBasicMaterial({ color: colors.inkSoft }));
  const hatch = own(new LineBasicMaterial({ color: colors.ink, transparent: true, opacity: 0.16 }));
  const dashed = own(new LineDashedMaterial({ color: colors.inkSoft, dashSize: 0.09, gapSize: 0.07 }));
  const rays = own(new LineDashedMaterial({ color: colors.copperDeep, dashSize: 0.06, gapSize: 0.06 }));

  // Faces sit a hair behind their outlines, so the ink edges never flicker.
  const solid = (color: Color | string) =>
    own(new MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));

  const start = tintsFor(swatches);
  const tinted: Record<Tint, MeshLambertMaterial> = {
    wall: solid(start.wall),
    floor: solid(start.floor),
    soft: solid(start.soft),
    accent: solid(start.accent),
    wood: solid(start.wood),
    rug: solid(start.rug),
  };
  const stone = solid(colors.limestone);
  const poche = solid(colors.ink);
  const glass = solid('#E3E9E6');
  const leaf = solid(colors.sage);
  const copper = solid(colors.copper);
  copper.side = DoubleSide;
  const bulb = own(new MeshBasicMaterial({ color: '#FFF4DA' }));
  const sun = own(new MeshBasicMaterial({ color: '#F0CF95', transparent: true, opacity: 0.55, depthWrite: false, side: DoubleSide }));

  // Walls are cut at H: the cut face (+y, index 2) is filled in ink, the poché of a section.
  const cut = [stone, stone, poche, stone, stone, stone];

  function add(group: Group, geometry: BufferGeometry, material: Material | Material[], at: readonly [number, number, number], edges: LineBasicMaterial | null = ink, threshold = 1) {
    own(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...at);
    group.add(mesh);
    if (edges) {
      const outline = new LineSegments(own(new EdgesGeometry(geometry, threshold)), edges);
      outline.position.set(...at);
      group.add(outline);
    }
  }

  /** A box between two corners. */
  function box(group: Group, a: readonly [number, number, number], b: readonly [number, number, number], material: Material | Material[], edges: LineBasicMaterial | null = ink) {
    add(group, new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), material, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], edges);
  }

  /** Line segments from a flat list of point pairs. */
  function lines(group: Group, points: number[], material: LineBasicMaterial | LineDashedMaterial) {
    const geometry = own(new BufferGeometry());
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    const segments = new LineSegments(geometry, material);
    if (material instanceof LineDashedMaterial) segments.computeLineDistances();
    group.add(segments);
  }

  /** The room's footprint at height y, as four segments: a layer's plate drawn dashed. */
  const outline = (y: number) => [
    ...[-W / 2, y, -D / 2, W / 2, y, -D / 2],
    ...[W / 2, y, -D / 2, W / 2, y, D / 2],
    ...[W / 2, y, D / 2, -W / 2, y, D / 2],
    ...[-W / 2, y, D / 2, -W / 2, y, -D / 2],
  ];

  // 01 Structure: slab, back wall with the window opening, side wall, dimensions.
  const structure = new Group();
  const back = [-D / 2 - T, -D / 2] as const;
  box(structure, [-W / 2 - T, -SLAB, -D / 2 - T], [W / 2, 0, D / 2], stone);
  box(structure, [-W / 2 - T, 0, back[0]], [WIN.x0, H, back[1]], cut);
  box(structure, [WIN.x1, 0, back[0]], [W / 2, H, back[1]], cut);
  box(structure, [WIN.x0, 0, back[0]], [WIN.x1, WIN.y0, back[1]], cut);
  box(structure, [WIN.x0, WIN.y1, back[0]], [WIN.x1, H, back[1]], cut);
  box(structure, [WIN.x0, WIN.y0, -D / 2 - T / 2 - 0.012], [WIN.x1, WIN.y1, -D / 2 - T / 2 + 0.012], glass);
  box(structure, [-W / 2 - T, 0, -D / 2], [-W / 2, H, D / 2], cut);

  const dz = DIM_Z;
  const dx = DIM_X;
  const tick = 0.08;
  lines(structure, [
    -W / 2, 0, D / 2 + 0.08, -W / 2, 0, dz + 0.12,
    W / 2, 0, D / 2 + 0.08, W / 2, 0, dz + 0.12,
    -W / 2, 0, dz, W / 2, 0, dz,
    -W / 2 - tick, 0, dz + tick, -W / 2 + tick, 0, dz - tick,
    W / 2 - tick, 0, dz + tick, W / 2 + tick, 0, dz - tick,
    W / 2 + 0.08, 0, -D / 2, dx + 0.12, 0, -D / 2,
    W / 2 + 0.08, 0, D / 2, dx + 0.12, 0, D / 2,
    dx, 0, -D / 2, dx, 0, D / 2,
    dx - tick, 0, -D / 2 + tick, dx + tick, 0, -D / 2 - tick,
    dx - tick, 0, D / 2 + tick, dx + tick, 0, D / 2 - tick,
  ], inkSoft);

  // 02 Surfaces: floor finish with its boards, wall finish around the window.
  const surfaces = new Group();
  const skin = [-D / 2, -D / 2 + 0.025] as const;
  box(surfaces, [-W / 2, 0, -D / 2], [W / 2, 0.03, D / 2], tinted.floor);
  box(surfaces, [-W / 2, 0.03, skin[0]], [WIN.x0, H, skin[1]], tinted.wall);
  box(surfaces, [WIN.x1, 0.03, skin[0]], [W / 2, H, skin[1]], tinted.wall);
  box(surfaces, [WIN.x0, 0.03, skin[0]], [WIN.x1, WIN.y0, skin[1]], tinted.wall);
  box(surfaces, [WIN.x0, WIN.y1, skin[0]], [WIN.x1, H, skin[1]], tinted.wall);
  box(surfaces, [-W / 2, 0.03, skin[1]], [-W / 2 + 0.025, H, D / 2], tinted.wall);
  const boards: number[] = [];
  for (let x = -W / 2 + 0.3; x < W / 2 - 0.05; x += 0.3) boards.push(x, 0.032, -D / 2 + 0.03, x, 0.032, D / 2);
  lines(surfaces, boards, hatch);

  // 03 Furniture: rug, sofa, round low table, shelving, a plant by the window.
  const furniture = new Group();
  lines(furniture, outline(0), dashed);
  const sofa = { x0: -1.95, x1: -0.2, z0: -D / 2 + 0.06, z1: -D / 2 + 0.96 };
  box(furniture, [-2.0, 0, -1.0], [0.3, 0.018, 0.62], tinted.rug);
  box(furniture, [sofa.x0 + 0.18, 0, sofa.z0], [sofa.x1 - 0.18, 0.42, sofa.z1], tinted.soft);
  box(furniture, [sofa.x0 + 0.18, 0.42, sofa.z0], [sofa.x1 - 0.18, 0.8, sofa.z0 + 0.22], tinted.soft);
  box(furniture, [sofa.x0, 0, sofa.z0], [sofa.x0 + 0.18, 0.6, sofa.z1], tinted.soft);
  box(furniture, [sofa.x1 - 0.18, 0, sofa.z0], [sofa.x1, 0.6, sofa.z1], tinted.soft);
  add(furniture, new CylinderGeometry(0.42, 0.42, 0.34, 40), tinted.wood, [-1.05, 0.17, -0.16], ink, 30);
  const shelf = { x0: -W / 2 + 0.03, x1: -W / 2 + 0.38, z0: 0.35, z1: 1.45, top: 1.08 };
  box(furniture, [shelf.x0, 0, shelf.z0], [shelf.x1, shelf.top, shelf.z0 + 0.03], tinted.wood);
  box(furniture, [shelf.x0, 0, shelf.z1 - 0.03], [shelf.x1, shelf.top, shelf.z1], tinted.wood);
  for (const y of [0.02, 0.37, 0.72, 1.05]) box(furniture, [shelf.x0, y, shelf.z0 + 0.03], [shelf.x1, y + 0.03, shelf.z1 - 0.03], tinted.wood);
  box(furniture, [shelf.x0 + 0.05, 0.4, shelf.z0 + 0.1], [shelf.x1 - 0.08, 0.62, shelf.z0 + 0.34], tinted.accent);
  box(furniture, [shelf.x0 + 0.05, 0.75, shelf.z1 - 0.52], [shelf.x1 - 0.1, 0.88, shelf.z1 - 0.2], tinted.soft);
  add(furniture, new CylinderGeometry(0.17, 0.13, 0.36, 28), stone, [1.7, 0.18, -D / 2 + 0.42], ink, 30);
  add(furniture, new IcosahedronGeometry(0.34, 0), leaf, [1.7, 0.7, -D / 2 + 0.42], ink, 10);

  // 04 Light: the ceiling plane, a pendant over the table, daylight from the window.
  const light = new Group();
  lines(light, outline(H), dashed);
  const pendant = { x: -1.05, z: -0.16 };
  lines(light, [pendant.x, H, pendant.z, pendant.x, H - 0.42, pendant.z], ink);
  add(light, new ConeGeometry(0.26, 0.22, 32, 1, true), copper, [pendant.x, H - 0.53, pendant.z], ink, 30);
  add(light, new SphereGeometry(0.06, 16, 12), bulb, [pendant.x, H - 0.6, pendant.z], null);
  lines(light, [
    pendant.x, H - 0.62, pendant.z, pendant.x - 0.42, 0.36, pendant.z,
    pendant.x, H - 0.62, pendant.z, pendant.x + 0.42, 0.36, pendant.z,
  ], rays);

  // Daylight falls through the window onto the floor (sun from behind the room, to the left).
  const ray = { x: -0.22, y: -0.6, z: 0.78 };
  const onFloor = (x: number, y: number) => {
    const s = (y - 0.035) / -ray.y;
    return [x + ray.x * s, 0.035, -D / 2 + ray.z * s] as const;
  };
  const sill = [onFloor(WIN.x0, WIN.y0), onFloor(WIN.x1, WIN.y0), onFloor(WIN.x1, WIN.y1), onFloor(WIN.x0, WIN.y1)];
  const patch = new BufferGeometry();
  patch.setAttribute('position', new Float32BufferAttribute(sill.flat(), 3));
  patch.setIndex([0, 1, 2, 0, 2, 3]);
  add(light, patch, sun, [0, 0, 0], null);
  const windowCorners = [
    [WIN.x0, WIN.y0],
    [WIN.x1, WIN.y0],
    [WIN.x1, WIN.y1],
    [WIN.x0, WIN.y1],
  ] as const;
  const daylight: number[] = [];
  windowCorners.forEach(([x, y], i) => daylight.push(x, y, -D / 2, ...sill[i]));
  sill.forEach((p, i) => daylight.push(...p, ...sill[(i + 1) % 4]));
  lines(light, daylight, rays);

  const root = new Group();
  root.add(structure, surfaces, furniture, light);

  return {
    root,
    layers: { structure, surfaces, furniture, light },
    tinted,
    dispose: () => owned.forEach((item) => item.dispose()),
  };
}
