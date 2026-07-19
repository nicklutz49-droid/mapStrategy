import type { Company } from './types';
import { typeDef } from './company';

/** Game-seconds of digging required to REACH each level — DESIGN §10, compressed for play. */
export const ENTRENCH_THRESHOLDS = [0, 1200, 7200, 21600];
export const ENTRENCH_NAMES = ['Open', 'Foxholes', 'Trenches', 'Fortified'];
/** Incoming soft-damage multiplier per level (1 = no protection). */
export const ENTRENCH_SOFT_MIT = [1, 0.75, 0.5, 0.3];

/** Vehicles get half the benefit (hull-down rather than under cover). */
export function entrenchHardMit(level: number): number {
  return (1 + ENTRENCH_SOFT_MIT[level]) / 2;
}

/** Advance digging while in digin stance and stationary. */
export function stepEntrench(c: Company, dt: number): void {
  if (c.stance !== 'digin' || c.order) return;
  c.entrenchProgress += dt * (typeDef(c).digMult ?? 1);
  let level = 0;
  for (let i = 1; i < ENTRENCH_THRESHOLDS.length; i++) {
    if (c.entrenchProgress >= ENTRENCH_THRESHOLDS[i]) level = i;
  }
  c.entrenchLevel = level;
}

/** Entrenchment is dug into the ground — moving abandons it. */
export function resetEntrench(c: Company): void {
  c.entrenchLevel = 0;
  c.entrenchProgress = 0;
}
