import type { Company, CompanyTypeDef, Side, WeaponDef } from './types';
import { COMPANY_TYPES } from '../data/companies';
import { WEAPONS, VEHICLES } from '../data/weapons';

let nextId = 1;

/** Reset id counter (tests / new scenarios). */
export function resetIds(): void {
  nextId = 1;
}

export function createCompany(
  side: Side,
  typeId: string,
  name: string,
  x: number,
  y: number,
): Company {
  const def = COMPANY_TYPES[typeId];
  if (!def) throw new Error(`Unknown company type: ${typeId}`);
  const weaponCounts: Record<string, number> = {};
  for (const w of def.weapons) weaponCounts[w.weaponId] = w.count;
  const veh = def.vehicles ? VEHICLES[def.vehicles.vehicleId] : null;
  return {
    id: nextId++,
    side,
    typeId,
    name,
    x,
    y,
    personnel: def.personnel,
    weaponCounts,
    vehicleHpPool: veh && def.vehicles ? veh.hp * def.vehicles.count : 0,
    order: null,
    stance: 'defend',
    engaged: false,
    shotAccum: {},
    destroyed: false,
    entrenchLevel: 0,
    entrenchProgress: 0,
    flank: 'none',
    lastFiredAt: -1e9,
  };
}

export function typeDef(c: Company): CompanyTypeDef {
  return COMPANY_TYPES[c.typeId];
}

export function aliveVehicles(c: Company): number {
  const def = typeDef(c);
  if (!def.vehicles) return 0;
  const veh = VEHICLES[def.vehicles.vehicleId];
  return Math.max(0, Math.ceil(c.vehicleHpPool / veh.hp));
}

export function vehicleArmor(c: Company): number {
  const def = typeDef(c);
  if (!def.vehicles) return 0;
  return VEHICLES[def.vehicles.vehicleId].armor;
}

export interface WeaponGroup {
  weapon: WeaponDef;
  /** weapons actually manned/mounted and able to fire this tick */
  operational: number;
}

/**
 * Compute operational weapon groups. Crew-served weapons are manned first
 * (heaviest crews first); leftover personnel operate individual weapons
 * (rifles/carbines). Vehicle-mounted weapons scale with surviving hulls.
 * This is where losing men silently silences guns — DESIGN.md §6.1.
 */
export function weaponGroups(c: Company): WeaponGroup[] {
  const def = typeDef(c);
  const groups: WeaponGroup[] = [];

  const carried = def.weapons
    .map((w) => ({ weapon: WEAPONS[w.weaponId], count: c.weaponCounts[w.weaponId] ?? 0 }))
    .filter((g) => g.count > 0);
  // Man heavy crew-served weapons first, small arms last.
  carried.sort((a, b) => b.weapon.crew - a.weapon.crew);

  let available = Math.floor(c.personnel);
  for (const g of carried) {
    const crew = Math.max(1, g.weapon.crew);
    const manned = Math.min(g.count, Math.floor(available / crew));
    available -= manned * crew;
    if (manned > 0) groups.push({ weapon: g.weapon, operational: manned });
  }

  if (def.vehicles) {
    const hulls = aliveVehicles(c);
    if (hulls > 0) {
      for (const vw of VEHICLES[def.vehicles.vehicleId].weapons) {
        groups.push({ weapon: WEAPONS[vw.weaponId], operational: hulls * vw.perVehicle });
      }
    }
  }
  return groups;
}

export function maxWeaponRange(c: Company): number {
  let r = 0;
  for (const g of weaponGroups(c)) r = Math.max(r, g.weapon.range);
  return r;
}

export function isDestroyed(c: Company): boolean {
  return c.personnel < 1 && aliveVehicles(c) === 0;
}

/** Fraction of original fighting strength, for UI bars. */
export function strengthFraction(c: Company): number {
  const def = typeDef(c);
  const veh = def.vehicles ? VEHICLES[def.vehicles.vehicleId] : null;
  const maxVehHp = veh && def.vehicles ? veh.hp * def.vehicles.count : 0;
  const total = def.personnel + maxVehHp;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, (c.personnel + c.vehicleHpPool) / total));
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}
