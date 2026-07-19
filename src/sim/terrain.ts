export type TerrainKind = 'open' | 'forest' | 'ruins' | 'marsh';

/** Circular terrain feature; later features win where they overlap. */
export interface TerrainFeature {
  kind: TerrainKind;
  x: number;
  y: number;
  r: number;
}

export interface TerrainProps {
  label: string;
  /** movement speed multiplier */
  speed: number;
  /** incoming soft-damage multiplier for units inside (cover) */
  cover: number;
  /** multiplier on the range at which units inside can be spotted */
  conceal: number;
}

export const TERRAIN: Record<TerrainKind, TerrainProps> = {
  open: { label: 'Open ground', speed: 1.0, cover: 1.0, conceal: 1.0 },
  forest: { label: 'Forest', speed: 0.6, cover: 0.85, conceal: 0.5 },
  ruins: { label: 'Ruins', speed: 0.5, cover: 0.7, conceal: 0.6 },
  marsh: { label: 'Marsh', speed: 0.45, cover: 1.0, conceal: 0.9 },
};

export function terrainAt(features: TerrainFeature[], x: number, y: number): TerrainKind {
  let kind: TerrainKind = 'open';
  for (const f of features) {
    const dx = x - f.x;
    const dy = y - f.y;
    if (dx * dx + dy * dy <= f.r * f.r) kind = f.kind;
  }
  return kind;
}
