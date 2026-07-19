import type { CompanyTypeDef } from '../sim/types';

/** Company roster — DESIGN.md §6.2. Speeds are m/s of game time. */
export const COMPANY_TYPES: Record<string, CompanyTypeDef> = {
  rifle: {
    id: 'rifle', name: 'Rifle Company', glyph: 'R',
    speed: 1.1, personnel: 120, sight: 800, cost: 100,
    weapons: [
      { weaponId: 'lasrifle', count: 110 },
      { weaponId: 'gpmg', count: 6 },
      { weaponId: 'light_at', count: 4 },
    ],
  },
  heavy: {
    id: 'heavy', name: 'Heavy Weapons Company', glyph: 'HW',
    speed: 0.9, personnel: 80, sight: 900, cost: 140,
    weapons: [
      { weaponId: 'hmg', count: 12 },
      { weaponId: 'mortar81', count: 6 },
      { weaponId: 'lasrifle', count: 30 },
    ],
  },
  at: {
    id: 'at', name: 'AT Company', glyph: 'AT',
    speed: 0.9, personnel: 60, sight: 900, cost: 160,
    weapons: [
      { weaponId: 'man_at', count: 12 },
      { weaponId: 'towed_at', count: 4 },
      { weaponId: 'carbine', count: 20 },
    ],
  },
  assault: {
    id: 'assault', name: 'Assault Company', glyph: 'AS',
    speed: 1.2, personnel: 100, sight: 700, cost: 130, digMult: 3,
    weapons: [
      { weaponId: 'carbine', count: 88 },
      { weaponId: 'flamer', count: 12 },
    ],
  },
  recon: {
    id: 'recon', name: 'Recon Company', glyph: 'RC',
    speed: 1.6, personnel: 60, sight: 1500, cost: 110,
    weapons: [{ weaponId: 'carbine', count: 55 }],
  },
  mech: {
    id: 'mech', name: 'Mechanized Infantry', glyph: 'ME',
    speed: 5.0, personnel: 100, sight: 900, cost: 300, controlWeight: 1.3,
    weapons: [
      { weaponId: 'lasrifle', count: 84 },
      { weaponId: 'gpmg', count: 4 },
    ],
    vehicles: { vehicleId: 'apc', count: 12 },
  },
  armored: {
    id: 'armored', name: 'Armored Company', glyph: 'AR',
    speed: 4.5, personnel: 0, sight: 800, cost: 450, controlWeight: 1.6,
    weapons: [],
    vehicles: { vehicleId: 'tank', count: 10 },
  },
  artillery: {
    id: 'artillery', name: 'Artillery Battery', glyph: 'AY',
    speed: 0.7, personnel: 70, sight: 600, cost: 400, controlWeight: 0.5,
    weapons: [
      { weaponId: 'arty120', count: 6 },
      { weaponId: 'carbine', count: 10 },
    ],
  },
  walker: {
    id: 'walker', name: 'Walker Company', glyph: 'WK',
    speed: 2.5, personnel: 0, sight: 1000, cost: 700, controlWeight: 2,
    weapons: [],
    vehicles: { vehicleId: 'walker', count: 4 },
  },
};
