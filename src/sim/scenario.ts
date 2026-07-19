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

  const add = (side: Side, typeId: string, name: string, x: number, y: number): Company => {
    const c = createCompany(side, typeId, name, x, y);
    world.companies.push(c);
    return c;
  };

  // --- Player line (west), holding ---
  add('player', 'rifle', '1st Company', 3400, 900);
  add('player', 'rifle', '2nd Company', 3400, 1600);
  add('player', 'rifle', '3rd Company', 3400, 2300);
  add('player', 'rifle', '4th Company', 3400, 3000);
  add('player', 'rifle', '5th Company', 3400, 3700);
  add('player', 'heavy', 'Support Company', 3050, 2000);
  add('player', 'at', 'AT Company', 3050, 2700);
  add('player', 'heavy', 'Fires Company', 3050, 3400);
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
