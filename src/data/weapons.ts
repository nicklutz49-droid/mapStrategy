import type { WeaponDef, VehicleDef } from '../sim/types';

/**
 * Weapon stat table — the balance starting point from DESIGN.md §7.
 * All rates are per game-minute; ranges in meters.
 */
export const WEAPONS: Record<string, WeaponDef> = {
  lasrifle: {
    id: 'lasrifle', name: 'Las-rifle',
    range: 400, accuracy: 0.12, rof: 6,
    softDamage: 0.06, hardDamage: 0, penetration: 0,
    crew: 1, targeting: 'soft',
  },
  carbine: {
    id: 'carbine', name: 'Las-carbine',
    range: 300, accuracy: 0.13, rof: 7,
    softDamage: 0.06, hardDamage: 0, penetration: 0,
    crew: 1, targeting: 'soft',
  },
  gpmg: {
    id: 'gpmg', name: 'GPMG',
    range: 800, accuracy: 0.2, rof: 25,
    softDamage: 0.12, hardDamage: 0, penetration: 0,
    crew: 3, targeting: 'soft',
  },
  hmg: {
    id: 'hmg', name: 'Heavy MG',
    range: 1200, accuracy: 0.2, rof: 20,
    softDamage: 0.15, hardDamage: 5, penetration: 1,
    crew: 4, targeting: 'dual',
  },
  light_at: {
    id: 'light_at', name: 'Rifle-grenade AT',
    range: 300, accuracy: 0.25, rof: 1,
    softDamage: 0.3, hardDamage: 25, penetration: 2,
    crew: 2, targeting: 'hard',
  },
  man_at: {
    id: 'man_at', name: 'AT launcher',
    range: 500, accuracy: 0.35, rof: 1.5,
    softDamage: 0.3, hardDamage: 45, penetration: 2,
    crew: 2, targeting: 'hard',
  },
  towed_at: {
    id: 'towed_at', name: 'Towed AT gun',
    range: 1500, accuracy: 0.4, rof: 4,
    softDamage: 0.5, hardDamage: 55, penetration: 3,
    crew: 6, targeting: 'hard',
  },
  flamer: {
    id: 'flamer', name: 'Flame projector',
    range: 80, accuracy: 0.6, rof: 6,
    softDamage: 0.8, hardDamage: 0, penetration: 0,
    crew: 2, targeting: 'soft',
  },
  mortar81: {
    id: 'mortar81', name: 'Mortar (81mm)',
    range: 3000, minRange: 200, accuracy: 0.12, rof: 8,
    softDamage: 0.5, hardDamage: 3, penetration: 1,
    crew: 4, targeting: 'soft', indirect: true,
  },
  arty120: {
    id: 'arty120', name: 'Field gun (120mm)',
    range: 8000, minRange: 1000, accuracy: 0.1, rof: 3,
    softDamage: 1.5, hardDamage: 20, penetration: 2,
    crew: 8, targeting: 'soft', indirect: true,
  },
  autocannon: {
    id: 'autocannon', name: 'Autocannon',
    range: 1000, accuracy: 0.28, rof: 12,
    softDamage: 0.3, hardDamage: 9, penetration: 1,
    crew: 0, targeting: 'dual',
  },
  tank_gun: {
    id: 'tank_gun', name: 'Tank cannon',
    range: 1800, accuracy: 0.35, rof: 4,
    softDamage: 0.8, hardDamage: 50, penetration: 3,
    crew: 0, targeting: 'dual',
  },
  coax_mg: {
    id: 'coax_mg', name: 'Coaxial MG',
    range: 800, accuracy: 0.18, rof: 22,
    softDamage: 0.12, hardDamage: 0, penetration: 0,
    crew: 0, targeting: 'soft',
  },
  walker_cannon: {
    id: 'walker_cannon', name: 'Walker heavy cannon',
    range: 2000, accuracy: 0.4, rof: 3,
    softDamage: 1.5, hardDamage: 70, penetration: 4,
    crew: 0, targeting: 'dual',
  },
  walker_mg: {
    id: 'walker_mg', name: 'Walker MG',
    range: 800, accuracy: 0.2, rof: 25,
    softDamage: 0.13, hardDamage: 0, penetration: 0,
    crew: 0, targeting: 'soft',
  },
};

export const VEHICLES: Record<string, VehicleDef> = {
  apc: {
    id: 'apc', name: 'APC',
    armor: 1, hp: 60,
    weapons: [{ weaponId: 'autocannon', perVehicle: 1 }],
  },
  tank: {
    id: 'tank', name: 'Battle tank',
    armor: 2, hp: 100,
    weapons: [
      { weaponId: 'tank_gun', perVehicle: 1 },
      { weaponId: 'coax_mg', perVehicle: 1 },
    ],
  },
  walker: {
    id: 'walker', name: 'War walker',
    armor: 3, hp: 400,
    weapons: [
      { weaponId: 'walker_cannon', perVehicle: 1 },
      { weaponId: 'walker_mg', perVehicle: 2 },
    ],
  },
};
