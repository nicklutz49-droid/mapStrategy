import { describe, expect, it } from 'vitest';
import { penFactor, rangeFalloff } from './combat';
import { World } from './world';
import { aliveVehicles, createCompany, resetIds, weaponGroups } from './company';

function makeWorld(seed = 7): World {
  resetIds();
  return new World({ width: 8000, height: 5000 }, seed);
}

/** Run until one side is destroyed or maxMinutes of game time pass. */
function runFight(world: World, maxMinutes: number): void {
  const ticks = (maxMinutes * 60) / 0.5;
  for (let i = 0; i < ticks; i++) {
    world.tick();
    if (world.alive('player').length === 0 || world.alive('enemy').length === 0) return;
  }
}

describe('armor gate (DESIGN §8)', () => {
  it('over-penetration does full damage, matched half, near-miss chip, else zero', () => {
    expect(penFactor(3, 2)).toBe(1.0);
    expect(penFactor(2, 2)).toBe(0.5);
    expect(penFactor(1, 2)).toBeCloseTo(0.1);
    expect(penFactor(0, 2)).toBe(0);
    expect(penFactor(0, 3)).toBe(0);
    expect(penFactor(4, 0)).toBe(1.0);
  });

  it('accuracy falls off past half range and is zero beyond range', () => {
    expect(rangeFalloff(100, 400)).toBe(1);
    expect(rangeFalloff(400, 400)).toBeCloseTo(0.3);
    expect(rangeFalloff(500, 400)).toBe(0);
  });
});

describe('crew allocation (DESIGN §6.1)', () => {
  it('mans crew-served weapons first, rifles get the remainder', () => {
    resetIds();
    const c = createCompany('player', 'rifle', 'test', 0, 0);
    const groups = weaponGroups(c);
    const byId = Object.fromEntries(groups.map((g) => [g.weapon.id, g.operational]));
    expect(byId['gpmg']).toBe(6); // 18 men
    expect(byId['light_at']).toBe(4); // 8 men
    expect(byId['lasrifle']).toBe(120 - 18 - 8); // remaining 94 of 110 rifles
  });

  it('casualties silence crew-served weapons before rifles run out', () => {
    resetIds();
    const c = createCompany('player', 'rifle', 'test', 0, 0);
    c.personnel = 20;
    const byId = Object.fromEntries(
      weaponGroups(c).map((g) => [g.weapon.id, g.operational]),
    );
    // 6 GPMG = 18 men, then only 2 left: 1 light AT team, 0 rifles
    expect(byId['gpmg']).toBe(6);
    expect(byId['light_at']).toBe(1);
    expect(byId['lasrifle']).toBeUndefined();
  });
});

describe('M1 acceptance fights (DESIGN §15)', () => {
  it('rifles bounce off a walker: rifle company alone cannot hurt hulls', () => {
    const world = makeWorld();
    const rifles = createCompany('player', 'rifle', 'rifles', 0, 0);
    const walker = createCompany('enemy', 'walker', 'walker', 350, 0);
    // strip the rifle company's AT grenades to isolate small arms
    rifles.weaponCounts['light_at'] = 0;
    world.companies.push(rifles, walker);
    runFight(world, 10);
    expect(walker.vehicleHpPool).toBe(4 * 400); // untouched
    expect(rifles.personnel).toBeLessThan(60); // walker mauls the infantry
  });

  it('an AT company deletes an armored company', () => {
    const world = makeWorld();
    const at = createCompany('player', 'at', 'at', 0, 0);
    const tanks = createCompany('enemy', 'armored', 'tanks', 1200, 0);
    world.companies.push(at, tanks);
    runFight(world, 15);
    expect(aliveVehicles(tanks)).toBe(0);
    expect(at.personnel).toBeGreaterThan(10); // costly but survivable
  });

  it('a rifle company alone loses badly to an armored company', () => {
    const world = makeWorld();
    const rifles = createCompany('player', 'rifle', 'rifles', 0, 0);
    const tanks = createCompany('enemy', 'armored', 'tanks', 900, 0);
    tanks.order = { kind: 'move', x: 100, y: 0 };
    world.companies.push(rifles, tanks);
    runFight(world, 20);
    expect(rifles.destroyed).toBe(true);
    expect(aliveVehicles(tanks)).toBeGreaterThan(5);
  });

  it('two equal rifle companies grind each other down over minutes, not seconds', () => {
    const world = makeWorld();
    const a = createCompany('player', 'rifle', 'a', 0, 0);
    const b = createCompany('enemy', 'rifle', 'b', 300, 0);
    world.companies.push(a, b);
    world.run((2 * 60) / 0.5); // 2 game-minutes
    expect(a.personnel).toBeGreaterThan(40);
    expect(b.personnel).toBeGreaterThan(40);
    expect(a.personnel).toBeLessThan(118);
    expect(b.personnel).toBeLessThan(118);
    runFight(world, 60);
    expect(world.alive().length).toBeLessThan(2); // someone eventually breaks
  });

  it('towed AT guns hurt a walker (matched tier = half damage)', () => {
    const world = makeWorld();
    const at = createCompany('player', 'at', 'at', 0, 0);
    const walker = createCompany('enemy', 'walker', 'walker', 1400, 0);
    world.companies.push(at, walker);
    world.run((5 * 60) / 0.5);
    expect(walker.vehicleHpPool).toBeLessThan(4 * 400);
  });

  it('sim is deterministic for a given seed', () => {
    const run = () => {
      const w = makeWorld(123);
      w.companies.push(
        createCompany('player', 'rifle', 'a', 0, 0),
        createCompany('enemy', 'rifle', 'b', 300, 0),
      );
      w.run(600);
      return [w.companies[0].personnel, w.companies[1].personnel];
    };
    expect(run()).toEqual(run());
  });
});
