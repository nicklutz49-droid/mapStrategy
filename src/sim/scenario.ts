import { World } from './world';
import { createCompany, resetIds } from './company';
import type { Company, Side } from './types';

/**
 * M1 demo scenario: the player brigade holds a north-south line while an
 * enemy assault wave advances from the east. World coords in meters,
 * x increases eastward, y southward.
 */
export function createDemoScenario(seed = 42): World {
  resetIds();
  const world = new World({ width: 8000, height: 5000 }, seed);

  // Terrain: a wooded band and ruins around no-man's-land, marsh in the south.
  world.features = [
    { kind: 'forest', x: 4600, y: 1100, r: 650 },
    { kind: 'forest', x: 2700, y: 700, r: 500 },
    { kind: 'ruins', x: 4100, y: 2500, r: 450 },
    { kind: 'forest', x: 2600, y: 4200, r: 550 },
    { kind: 'ruins', x: 5300, y: 3500, r: 400 },
    { kind: 'marsh', x: 5900, y: 4400, r: 600 },
  ];

  const add = (side: Side, typeId: string, name: string, x: number, y: number): Company => {
    const c = createCompany(side, typeId, name, x, y);
    world.companies.push(c);
    return c;
  };

  // --- Player line (west), holding in pre-dug foxholes ---
  const dug = (typeId: string, name: string, x: number, y: number) => {
    const c = add('player', typeId, name, x, y);
    c.stance = 'digin';
    c.entrenchProgress = 1400; // old positions: foxholes already, digging on
    c.entrenchLevel = 1;
    return c;
  };
  dug('rifle', '1st Company', 3400, 900);
  dug('rifle', '2nd Company', 3400, 1600);
  dug('rifle', '3rd Company', 3400, 2300);
  dug('rifle', '4th Company', 3400, 3000);
  dug('rifle', '5th Company', 3400, 3700);
  dug('heavy', 'Support Company', 3050, 2000);
  dug('at', 'AT Company', 3050, 2700);
  dug('heavy', 'Fires Company', 3050, 3400);
  // Reserves
  add('player', 'mech', 'Mobile Reserve', 2500, 1400);
  add('player', 'armored', 'Panzer Company', 2500, 2500);
  add('player', 'walker', 'Walker Detachment', 2400, 3200);
  add('player', 'recon', 'Recon Company', 3700, 4300);

  // --- Enemy assault wave (east), advancing on the line ---
  const push = (typeId: string, name: string, x: number, y: number, tx: number, ty: number) => {
    const c = add('enemy', typeId, name, x, y);
    c.order = { kind: 'move', x: tx, y: ty };
    c.stance = 'advance';
  };
  push('rifle', 'Assault Grp A', 6200, 1000, 3500, 1000);
  push('rifle', 'Assault Grp B', 6200, 1500, 3500, 1600);
  push('rifle', 'Assault Grp C', 6300, 2100, 3500, 2200);
  push('rifle', 'Assault Grp D', 6300, 2700, 3500, 2800);
  push('rifle', 'Assault Grp E', 6200, 3300, 3500, 3400);
  push('rifle', 'Assault Grp F', 6200, 3900, 3500, 3800);
  push('heavy', 'Barrage Grp', 6600, 2400, 4300, 2400);
  push('at', 'Hunter Grp', 6600, 3000, 4200, 3000);
  push('armored', 'Breaker Grp', 6900, 2000, 3800, 2100);
  push('walker', 'Colossus Grp', 7000, 2600, 3900, 2600);

  return world;
}
