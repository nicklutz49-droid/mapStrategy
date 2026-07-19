import type { Company, Side } from './types';
import { dist, typeDef } from './company';
import { TERRAIN, terrainAt, type TerrainFeature } from './terrain';

/** Ghost markers live this many game-seconds before fading out entirely. */
export const GHOST_LIFETIME = 3600;
/** Muzzle flash: firing within this window defeats concealment. */
const FLASH_WINDOW = 15;

export interface Ghost {
  companyId: number;
  typeId: string;
  x: number;
  y: number;
  /** game-time when contact was lost */
  time: number;
}

/**
 * Line-of-sight fog with intel decay — DESIGN §11.
 * Each side sees hostiles within a friendly company's sight radius
 * (shrunk by the target's terrain concealment, negated briefly by firing).
 * Contacts that slip away leave aging ghost markers at last-known position.
 */
export class FogState {
  spotted: Record<Side, Set<number>> = { player: new Set(), enemy: new Set() };
  ghosts: Record<Side, Map<number, Ghost>> = { player: new Map(), enemy: new Map() };
  /** last position at which each currently-spotted contact was actually observed */
  private lastSeen: Record<Side, Map<number, { x: number; y: number }>> = {
    player: new Map(),
    enemy: new Map(),
  };

  update(
    playerUnits: Company[],
    enemyUnits: Company[],
    features: TerrainFeature[],
    time: number,
  ): void {
    this.updateSide('player', playerUnits, enemyUnits, features, time);
    this.updateSide('enemy', enemyUnits, playerUnits, features, time);
  }

  private updateSide(
    side: Side,
    friendly: Company[],
    hostiles: Company[],
    features: TerrainFeature[],
    time: number,
  ): void {
    const prev = this.spotted[side];
    const next = new Set<number>();
    const ghosts = this.ghosts[side];

    const lastSeen = this.lastSeen[side];
    for (const e of hostiles) {
      const flash = time - e.lastFiredAt < FLASH_WINDOW;
      const conceal = flash ? 1 : TERRAIN[terrainAt(features, e.x, e.y)].conceal;
      for (const f of friendly) {
        if (dist(f.x, f.y, e.x, e.y) <= typeDef(f).sight * conceal) {
          next.add(e.id);
          lastSeen.set(e.id, { x: e.x, y: e.y });
          break;
        }
      }
    }

    // Contacts lost this tick become ghosts at their last OBSERVED position
    // (not wherever they have moved to since — that would leak intel).
    for (const e of hostiles) {
      if (prev.has(e.id) && !next.has(e.id)) {
        const seen = lastSeen.get(e.id) ?? { x: e.x, y: e.y };
        ghosts.set(e.id, { companyId: e.id, typeId: e.typeId, x: seen.x, y: seen.y, time });
        lastSeen.delete(e.id);
      }
    }
    for (const [id, g] of ghosts) {
      if (next.has(id) || time - g.time > GHOST_LIFETIME) ghosts.delete(id);
    }

    this.spotted[side] = next;
  }

  /** Hostiles of `ofSide`'s opponent that `ofSide` can currently see. */
  visibleTo(ofSide: Side, hostiles: Company[]): Company[] {
    const seen = this.spotted[ofSide];
    return hostiles.filter((h) => seen.has(h.id));
  }
}
