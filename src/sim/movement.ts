import type { Company } from './types';
import { dist, maxWeaponRange, typeDef } from './company';
import { TERRAIN, terrainAt, type TerrainFeature } from './terrain';
import { resetEntrench } from './entrench';

const ARRIVE_DIST = 15; // meters

/**
 * Advance a company toward its destination. Companies with a move order
 * halt to fight when a *spotted* enemy is inside 80% of their best weapon
 * range (attack-move is the only move in v1) and resume when clear.
 * Terrain scales speed; actually moving abandons any entrenchment.
 */
export function stepMovement(
  c: Company,
  visibleEnemies: Company[],
  features: TerrainFeature[],
  dt: number,
): void {
  if (!c.order) {
    c.engaged = false;
    return;
  }

  const engageRange = maxWeaponRange(c) * 0.8;
  c.engaged = visibleEnemies.some(
    (e) => !e.destroyed && dist(c.x, c.y, e.x, e.y) <= engageRange,
  );
  if (c.engaged) return;

  const { x: tx, y: ty } = c.order;
  const d = dist(c.x, c.y, tx, ty);
  if (d <= ARRIVE_DIST) {
    c.order = null;
    c.stance = 'defend';
    return;
  }
  const terrainSpeed = TERRAIN[terrainAt(features, c.x, c.y)].speed;
  const step = Math.min(d, typeDef(c).speed * terrainSpeed * dt);
  c.x += ((tx - c.x) / d) * step;
  c.y += ((ty - c.y) / d) * step;
  resetEntrench(c);
}
