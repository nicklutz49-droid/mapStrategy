import type { Company, FlankStatus } from './types';
import { dist } from './company';

/** Enemies within this range press on a company's perimeter. */
export const FLANK_RANGE = 900;
/** Threat bearings spanning at least this arc mean the unit is flanked. */
export const FLANK_ARC_DEG = 160;

/**
 * Envelopment status from threat geometry — DESIGN addendum:
 * a company attacked from directions spanning a wide arc is FLANKED;
 * a company with no zone-of-control path back to its own rear is
 * SURROUNDED (checked by the caller via ControlGrid and passed in).
 */
export function computeFlankStatus(
  c: Company,
  enemies: Company[],
  cutOff: boolean,
): FlankStatus {
  if (cutOff) return 'surrounded';

  const bearings: number[] = [];
  for (const e of enemies) {
    if (e.destroyed) continue;
    if (dist(c.x, c.y, e.x, e.y) > FLANK_RANGE) continue;
    bearings.push(Math.atan2(e.y - c.y, e.x - c.x));
  }
  if (bearings.length < 2) return 'none';

  bearings.sort((a, b) => a - b);
  let maxGap = 0;
  for (let i = 0; i < bearings.length; i++) {
    const next = i + 1 < bearings.length ? bearings[i + 1] : bearings[0] + Math.PI * 2;
    maxGap = Math.max(maxGap, next - bearings[i]);
  }
  const coverage = 360 - (maxGap * 180) / Math.PI;
  return coverage >= FLANK_ARC_DEG ? 'flanked' : 'none';
}

/** Incoming damage multiplier while enveloped (enfilade, no safe rear). */
export function flankDamageMult(f: FlankStatus): number {
  return f === 'surrounded' ? 1.6 : f === 'flanked' ? 1.3 : 1;
}

/** Own accuracy multiplier while enveloped (fighting in all directions). */
export function flankAccuracyMult(f: FlankStatus): number {
  return f === 'surrounded' ? 0.7 : f === 'flanked' ? 0.85 : 1;
}
