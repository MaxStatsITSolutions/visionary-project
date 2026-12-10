import type { RoomCode, StyleCode } from './taxonomy';

/**
 * The Explore catalogue: demonstration concepts, one source for Explore,
 * Home and Studio. Two kinds, always labelled as what they are:
 *
 * - `render`: a pre-made concept image of the same living room
 *   (public/media/interiors, see docs/FINAL_DELIVERY.md for provenance).
 *   Each pairs with the empty-room "before" photo taken from the same camera.
 * - `study`: a drawn study, generated in the browser from the style's palette
 *   (src/components/drawing/RoomStudy.tsx). No photo exists for these rooms.
 *
 * None of them is generated from a visitor's photo.
 */
export type Concept = {
  id: string;
  title: string;
  style: StyleCode;
  room: RoomCode;
  kind: 'render' | 'study';
  /** Basename in /public/media/interiors, for renders. */
  image?: string;
  summary: string;
  /** Three design moves, drawn as annotations. */
  moves: [string, string, string];
};

export const concepts: Concept[] = [
  {
    id: 'japandi-living-room',
    title: 'Oak and paper living room',
    style: 'japandi',
    room: 'living-room',
    kind: 'render',
    image: 'japandi',
    summary: 'A low oak horizon, paper light and a single linen sofa. Everything that is not used every day goes behind doors.',
    moves: ['Low oak media bench', 'Washi pendant, warm 2700 K', 'Linen sofa, no cushions'],
  },
  {
    id: 'wabi-sabi-living-room',
    title: 'Lime and clay living room',
    style: 'wabi-sabi',
    room: 'living-room',
    kind: 'render',
    image: 'wabi-sabi',
    summary: 'Lime-washed walls, a clay-toned floor and worn timber. Texture does the work that colour usually does.',
    moves: ['Lime plaster on all walls', 'Travertine side table', 'Raw clay vessels'],
  },
  {
    id: 'mid-century-living-room',
    title: 'Walnut horizon living room',
    style: 'mid-century',
    room: 'living-room',
    kind: 'render',
    image: 'mid-century',
    summary: 'Walnut curves, a velvet sofa in a deep tone and brass that catches the evening light.',
    moves: ['Walnut sideboard on tapered legs', 'Velvet three-seater', 'Brass arc lamp'],
  },
  {
    id: 'scandinavian-living-room',
    title: 'Ash and wool living room',
    style: 'scandinavian',
    room: 'living-room',
    kind: 'render',
    image: 'scandinavian',
    summary: 'Pale ash, soft wool and long northern light. Bright without feeling cold.',
    moves: ['Ash floor, matt oil', 'Wool rug, oatmeal', 'Paper floor lamp'],
  },
  {
    id: 'industrial-living-room',
    title: 'Brick and steel living room',
    style: 'industrial',
    room: 'living-room',
    kind: 'render',
    image: 'industrial',
    summary: 'Exposed brick, blackened steel and a cognac leather sofa. Raw materials, warm light.',
    moves: ['Brick slip feature wall', 'Blackened steel shelving', 'Cognac leather sofa'],
  },
  {
    id: 'mediterranean-living-room',
    title: 'Terracotta and whitewash living room',
    style: 'mediterranean',
    room: 'living-room',
    kind: 'render',
    image: 'mediterranean',
    summary: 'Whitewashed walls, sun-baked terracotta underfoot and rattan in the shade.',
    moves: ['Terracotta tile floor', 'Whitewashed walls', 'Rattan lounge chair'],
  },
  {
    id: 'japandi-bedroom',
    title: 'Low platform bedroom',
    style: 'japandi',
    room: 'bedroom',
    kind: 'study',
    summary: 'A low oak platform, paper light on both sides and a wardrobe wall that disappears.',
    moves: ['Oak platform bed, 25 cm high', 'Paper bedside lights', 'Flush wardrobe wall'],
  },
  {
    id: 'wabi-sabi-bathroom',
    title: 'Travertine and lime bathroom',
    style: 'wabi-sabi',
    room: 'bathroom',
    kind: 'study',
    summary: 'A freestanding stone-toned tub, lime plaster in the wet zone and one worn timber stool.',
    moves: ['Tadelakt-style lime walls', 'Travertine basin', 'Freestanding tub'],
  },
  {
    id: 'mid-century-home-office',
    title: 'Walnut study',
    style: 'mid-century',
    room: 'home-office',
    kind: 'study',
    summary: 'A walnut desk facing the window, an open shelf wall and a green desk lamp for late work.',
    moves: ['Walnut desk at the window', 'Open shelving wall', 'Brass desk lamp'],
  },
  {
    id: 'scandinavian-kitchen',
    title: 'Ash and tile kitchen',
    style: 'scandinavian',
    room: 'kitchen',
    kind: 'study',
    summary: 'Ash fronts, a white tile splashback and an island that doubles as the breakfast table.',
    moves: ['Ash cabinet fronts', 'White tile splashback', 'Island with seating'],
  },
  {
    id: 'industrial-dining-room',
    title: 'Steel and oak dining room',
    style: 'industrial',
    room: 'dining-room',
    kind: 'study',
    summary: 'A long oak table on steel legs under a row of black pendants, against a brick wall.',
    moves: ['Oak table on steel frame', 'Black enamel pendants', 'Brick wall, left raw'],
  },
  {
    id: 'mediterranean-kitchen',
    title: 'Terracotta kitchen',
    style: 'mediterranean',
    room: 'kitchen',
    kind: 'study',
    summary: 'Terracotta floor tiles, whitewashed fronts and a blue accent where the morning light lands.',
    moves: ['Terracotta floor', 'Whitewashed fronts', 'Blue tile accent'],
  },
];

export const conceptById = (id: string) => concepts.find((c) => c.id === id) ?? null;
