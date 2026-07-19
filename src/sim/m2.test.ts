import { describe, expect, it } from 'vitest';
import { World } from './world';
import { createCompany, resetIds } from './company';
import { computeFlankStatus, flankDamageMult } from './flank';
import type { Company } from './types';

function makeWorld(seed = 7): World {
  resetIds();
  return new World({ width: 8000, height: 5000 }, seed);
}

describe('zone of control & encirclement', () => {
  it('a company ringed by enemies is cut off from its rear', () => {
    const world = makeWorld();
    const pocket = createCompany('player', 'rifle', 'pocket', 6500, 2500);
    world.companies.push(pocket);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      world.companies.push(
        createCompany('enemy', 'rifle', `ring${i}`, 6500 + Math.cos(a) * 700, 2500 + Math.sin(a) * 700),
      );
    }
    world.grid.update(world.companies);
    expect(world.grid.isCutOff(pocket)).toBe(true);
    world.tick();
    expect(pocket.flank).toBe('surrounded');
  });

  it('a frontline company facing enemies to one side is not cut off', () => {
    const world = makeWorld();
    const holder = createCompany('player', 'rifle', 'holder', 3400, 2500);
    world.companies.push(holder);
    world.companies.push(createCompany('enemy', 'rifle', 'attacker', 4200, 2500));
    world.grid.update(world.companies);
    expect(world.grid.isCutOff(holder)).toBe(false);
    world.tick();
    expect(holder.flank).toBe('none');
  });
});

describe('flanking', () => {
  const mk = (x: number, y: number, side: 'player' | 'enemy' = 'enemy'): Company =>
    createCompany(side, 'rifle', `u${x},${y}`, x, y);

  it('threats from opposite directions flank a company', () => {
    resetIds();
    const c = mk(0, 0, 'player');
    expect(computeFlankStatus(c, [mk(400, 0), mk(-400, 0)], false)).toBe('flanked');
  });

  it('threats from one direction do not', () => {
    resetIds();
    const c = mk(0, 0, 'player');
    expect(computeFlankStatus(c, [mk(400, 0)], false)).toBe('none');
    expect(computeFlankStatus(c, [mk(400, 0), mk(400, 150)], false)).toBe('none');
  });

  it('distant enemies do not count toward flanking', () => {
    resetIds();
    const c = mk(0, 0, 'player');
    expect(computeFlankStatus(c, [mk(2000, 0), mk(-2000, 0)], false)).toBe('none');
  });

  it('being cut off dominates and multiplies incoming damage hardest', () => {
    expect(flankDamageMult('surrounded')).toBeGreaterThan(flankDamageMult('flanked'));
    expect(flankDamageMult('flanked')).toBeGreaterThan(flankDamageMult('none'));
  });
});

describe('entrenchment', () => {
  it('digging in reaches foxholes after the threshold time', () => {
    const world = makeWorld();
    const digger = createCompany('player', 'rifle', 'digger', 2000, 2000);
    digger.stance = 'digin';
    world.companies.push(digger);
    world.run(2400); // 1200 game-seconds
    expect(digger.entrenchLevel).toBeGreaterThanOrEqual(1);
  });

  it('a fortified defender takes far fewer casualties than one in the open', () => {
    const casualtiesWithEntrench = (level: number, progress: number): number => {
      const world = makeWorld(99);
      const defender = createCompany('player', 'rifle', 'defender', 0, 0);
      defender.entrenchLevel = level;
      defender.entrenchProgress = progress;
      const attacker = createCompany('enemy', 'rifle', 'attacker', 300, 0);
      world.companies.push(defender, attacker);
      world.run((4 * 60) / 0.5);
      return 120 - defender.personnel;
    };
    const open = casualtiesWithEntrench(0, 0);
    const fortified = casualtiesWithEntrench(3, 22000);
    expect(fortified).toBeLessThan(open * 0.6);
  });

  it('moving abandons the position', () => {
    const world = makeWorld();
    const digger = createCompany('player', 'rifle', 'digger', 2000, 2000);
    digger.entrenchLevel = 2;
    digger.entrenchProgress = 8000;
    digger.order = { kind: 'move', x: 3000, y: 2000 };
    world.companies.push(digger);
    world.run(10);
    expect(digger.entrenchLevel).toBe(0);
  });
});

describe('fog of war', () => {
  it('unseen enemies are neither spotted nor shot at', () => {
    const world = makeWorld();
    const rifles = createCompany('player', 'rifle', 'rifles', 1000, 1000);
    const far = createCompany('enemy', 'rifle', 'far', 2600, 1000); // 1600m > 800 sight
    far.stance = 'holdfire';
    world.companies.push(rifles, far);
    world.run(40);
    expect(world.fog.spotted.player.has(far.id)).toBe(false);
    expect(far.personnel).toBe(120);
    expect(rifles.personnel).toBe(120);
  });

  it('enemies in sight range are spotted and engaged', () => {
    const world = makeWorld();
    const rifles = createCompany('player', 'rifle', 'rifles', 1000, 1000);
    const near = createCompany('enemy', 'rifle', 'near', 1350, 1000);
    world.companies.push(rifles, near);
    world.run(40);
    expect(world.fog.spotted.player.has(near.id)).toBe(true);
    expect(near.personnel).toBeLessThan(120);
  });

  it('forest concealment shortens spotting range, but firing gives you away', () => {
    const world = makeWorld();
    world.features = [{ kind: 'forest', x: 1600, y: 1000, r: 300 }];
    const rifles = createCompany('player', 'rifle', 'rifles', 1000, 1000);
    // 600m away, in forest: spotted only within 800 * 0.5 = 400m
    const lurker = createCompany('enemy', 'rifle', 'lurker', 1600, 1000);
    lurker.stance = 'holdfire';
    world.companies.push(rifles, lurker);
    world.run(20);
    expect(world.fog.spotted.player.has(lurker.id)).toBe(false);

    lurker.stance = 'defend'; // opens fire (it can see the player at 600 < 800)
    world.run(20);
    expect(world.fog.spotted.player.has(lurker.id)).toBe(true);
  });

  it('lost contacts leave a ghost at last known position', () => {
    const world = makeWorld();
    const rifles = createCompany('player', 'rifle', 'rifles', 1000, 1000);
    const contact = createCompany('enemy', 'rifle', 'contact', 1500, 1000);
    contact.stance = 'holdfire';
    rifles.stance = 'holdfire';
    world.companies.push(rifles, contact);
    world.run(4);
    expect(world.fog.spotted.player.has(contact.id)).toBe(true);

    contact.x = 6000; // slips away
    world.run(40); // > muzzle-flash window
    expect(world.fog.spotted.player.has(contact.id)).toBe(false);
    const ghost = world.fog.ghosts.player.get(contact.id);
    expect(ghost).toBeDefined();
    expect(ghost!.x).toBeLessThan(2000); // remembered near where it was lost
  });
});
