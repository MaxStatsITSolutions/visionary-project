/** The sample room's layers, top to bottom (shared by the drawing and the 3D model). */
export const LAYERS = [
  { id: 'light', label: 'Light', note: 'Pendant and daylight from the window' },
  { id: 'furniture', label: 'Furniture', note: 'Sofa, low table, shelving, rug' },
  { id: 'surfaces', label: 'Surfaces', note: 'Wall finish and floor, from the palette' },
  { id: 'structure', label: 'Structure', note: 'Floor slab, walls, window opening' },
] as const;
export type LayerId = (typeof LAYERS)[number]['id'];
