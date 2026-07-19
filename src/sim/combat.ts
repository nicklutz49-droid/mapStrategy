import type { Company, FireEvent } from './types';
import type { Rng } from './rng';
import type { WeaponGroup } from './company';
import { aliveVehicles, dist, vehicleArmor, weaponGroups } from './company';
import { VEHICLES } from '../data/weapons';
import { COMPANY_TYPES } from '../data/companies';
import { TERRAIN, terrainAt, type TerrainFeature } from './terrain';
import { ENTRENCH_SOFT_MIT, entrenchHardMit } from './entrench';
import { flankAccuracyMult, flankDamageMult } from './flank';

/** Environment the combat step needs beyond the two companies. */
export interface CombatContext {
  features: TerrainFeature[];
  time: number;
}

/**
 * The armor gate — DESIGN.md §8. Hard, readable counters:
 * over-penetration = full damage, matched = half, one tier short = chip
 * damage (tracks/optics), two or more short = nothing at all.
 */
export function penFactor(pen: number, armor: number): number {
  if (pen > armor) return 1.0;
  if (pen === armor) return 0.5;
  if (pen === armor - 1) return 0.1;
  return 0;
}

/** Hit chance falls linearly from full accuracy at half range to 30% of it at max. */
export function rangeFalloff(distance: number, range: number): number {
  if (distance > range) return 0;
  const half = range / 2;
  if (distance <= half) return 1;
  return 1 - 0.7 * ((distance - half) / half);
}

interface TargetChoice {
  target: Company;
  /** true = shoot at the vehicles, false = shoot at the men */
  atVehicles: boolean;
  distance: number;
}

/**
 * Pick the best target for one weapon group.
 * Hard-targeting weapons hunt armor they can hurt; soft weapons hunt personnel;
 * dual weapons prefer armor when their penetration is effective.
 */
export function chooseTarget(
  shooter: Company,
  group: WeaponGroup,
  enemies: Company[],
): TargetChoice | null {
  const w = group.weapon;
  let best: TargetChoice | null = null;
  let bestScore = -Infinity;

  for (const e of enemies) {
    if (e.destroyed) continue;
    const d = dist(shooter.x, shooter.y, e.x, e.y);
    if (d > w.range || d < (w.minRange ?? 0)) continue;

    const hulls = aliveVehicles(e);
    const softAvail = e.personnel >= 1;
    const hardAvail = hulls > 0 && penFactor(w.penetration, vehicleArmor(e)) > 0;

    let atVehicles: boolean;
    let score: number;
    if (w.targeting === 'hard') {
      if (hardAvail) {
        atVehicles = true;
        score = 100;
      } else if (softAvail && w.softDamage > 0) {
        atVehicles = false;
        score = 10;
      } else continue;
    } else if (w.targeting === 'soft') {
      if (!softAvail || w.softDamage <= 0) continue;
      atVehicles = false;
      score = 100;
    } else {
      // dual: prefer armor it can meaningfully hurt
      if (hardAvail && penFactor(w.penetration, vehicleArmor(e)) >= 0.5) {
        atVehicles = true;
        score = 100;
      } else if (softAvail) {
        atVehicles = false;
        score = 60;
      } else if (hardAvail) {
        atVehicles = true;
        score = 40;
      } else continue;
    }

    // Closer targets are more urgent within the same preference class.
    score -= d / w.range;
    if (score > bestScore) {
      bestScore = score;
      best = { target: e, atVehicles, distance: d };
    }
  }
  return best;
}

export interface FireResult {
  events: FireEvent[];
  /** company ids that fired this tick (kept engaged) */
  firedCompanyIds: Set<number>;
}

/**
 * Resolve one tick of fire from `shooter` against candidate enemies.
 * dt is game-seconds. Mutates targets (casualties / vehicle damage).
 */
export function resolveFire(
  shooter: Company,
  enemies: Company[],
  dt: number,
  rng: Rng,
  out: FireResult,
  ctx: CombatContext,
): void {
  if (shooter.stance === 'holdfire') return;
  const moving = shooter.order !== null && !shooter.engaged;
  const accuracyMod = (moving ? 0.6 : 1.0) * flankAccuracyMult(shooter.flank);

  for (const group of weaponGroups(shooter)) {
    const w = group.weapon;
    const choice = chooseTarget(shooter, group, enemies);
    if (!choice) continue;

    const owed = (shooter.shotAccum[w.id] ?? 0) + (group.operational * w.rof * dt) / 60;
    const shots = Math.floor(owed);
    shooter.shotAccum[w.id] = owed - shots;
    if (shots <= 0) continue;

    const hitChance =
      w.accuracy * rangeFalloff(choice.distance, w.range) * accuracyMod;
    let hits = 0;
    for (let i = 0; i < shots; i++) if (rng() < hitChance) hits++;
    shooter.lastFiredAt = ctx.time;
    if (hits > 0) {
      const t = choice.target;
      // Target protection: terrain cover and entrenchment shield personnel
      // fully, vehicles at half effect; envelopment strips protection away.
      const cover = TERRAIN[terrainAt(ctx.features, t.x, t.y)].cover;
      const envelop = flankDamageMult(t.flank);
      const softMult = cover * ENTRENCH_SOFT_MIT[t.entrenchLevel] * envelop;
      const hardMult = ((1 + cover) / 2) * entrenchHardMit(t.entrenchLevel) * envelop;
      applyHits(t, w.penetration, w.softDamage * softMult, w.hardDamage * hardMult, hits, choice.atVehicles);
    }

    out.events.push({
      fromX: shooter.x, fromY: shooter.y,
      toX: choice.target.x, toY: choice.target.y,
      weaponId: w.id, hits, side: shooter.side,
    });
    out.firedCompanyIds.add(shooter.id);
  }
}

function applyHits(
  target: Company,
  pen: number,
  softDamage: number,
  hardDamage: number,
  hits: number,
  atVehicles: boolean,
): void {
  if (atVehicles) {
    const def = COMPANY_TYPES[target.typeId];
    if (!def.vehicles) return;
    const armor = VEHICLES[def.vehicles.vehicleId].armor;
    target.vehicleHpPool = Math.max(
      0,
      target.vehicleHpPool - hits * hardDamage * penFactor(pen, armor),
    );
  } else {
    target.personnel = Math.max(0, target.personnel - hits * softDamage);
  }
}
