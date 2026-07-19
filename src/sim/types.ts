export type Side = 'player' | 'enemy';

/** What a weapon is built to engage. Dual weapons pick armor when effective. */
export type Targeting = 'soft' | 'hard' | 'dual';

export type Stance = 'defend' | 'advance' | 'digin' | 'holdfire';

/** Tactical envelopment state, recomputed by the sim each control update. */
export type FlankStatus = 'none' | 'flanked' | 'surrounded';

export interface WeaponDef {
  id: string;
  name: string;
  /** max effective range, meters */
  range: number;
  /** minimum range (indirect weapons), meters */
  minRange?: number;
  /** base hit chance at <= half range; falls off toward max range */
  accuracy: number;
  /** shots (or bursts) per game-minute, per weapon */
  rof: number;
  /** casualties inflicted per hit against personnel */
  softDamage: number;
  /** vehicle HP inflicted per penetrating hit */
  hardDamage: number;
  /** armor tier this weapon defeats (0-4) */
  penetration: number;
  /** personnel required to operate; 0 = vehicle-mounted */
  crew: number;
  targeting: Targeting;
  indirect?: boolean;
}

export interface VehicleDef {
  id: string;
  name: string;
  /** armor tier 0-4 */
  armor: number;
  /** hit points per hull */
  hp: number;
  /** weapons carried by each hull */
  weapons: { weaponId: string; perVehicle: number }[];
}

export interface CompanyTypeDef {
  id: string;
  name: string;
  /** short glyph shown on the map icon */
  glyph: string;
  /** cross-country speed, m/s of game time */
  speed: number;
  /** authorized personnel */
  personnel: number;
  /** spotting radius, meters */
  sight: number;
  /** relative weight of the control field this company projects (default 1) */
  controlWeight?: number;
  /** entrenchment dig speed multiplier (engineers dig faster) */
  digMult?: number;
  /** crew-served / hand weapons carried by the company */
  weapons: { weaponId: string; count: number }[];
  vehicles?: { vehicleId: string; count: number };
  /** requisition cost (campaign layer, M4) */
  cost: number;
}

export interface Order {
  kind: 'move';
  x: number;
  y: number;
}

export interface Company {
  id: number;
  side: Side;
  typeId: string;
  name: string;
  x: number;
  y: number;
  /** current personnel (fractional casualties accumulate) */
  personnel: number;
  /** remaining weapons by weaponId (attrition can destroy weapons, not just crews) */
  weaponCounts: Record<string, number>;
  /** total HP remaining across all hulls; alive hulls = ceil(pool / def.hp) */
  vehicleHpPool: number;
  order: Order | null;
  stance: Stance;
  /** true while stopped to fight during a move order */
  engaged: boolean;
  /** fractional shots owed per weaponId, carried between ticks */
  shotAccum: Record<string, number>;
  destroyed: boolean;
  /** entrenchment: level 0-3 and game-seconds of digging accumulated */
  entrenchLevel: number;
  entrenchProgress: number;
  /** envelopment status (debuffs applied in combat) */
  flank: FlankStatus;
  /** game-time of last shot fired (muzzle flash defeats concealment) */
  lastFiredAt: number;
}

/** One resolved volley, for tracers/feedback. Cleared each tick. */
export interface FireEvent {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  weaponId: string;
  hits: number;
  side: Side;
}

export interface WorldEvent {
  time: number;
  text: string;
}
