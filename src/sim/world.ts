import type { Company, FireEvent, Side, WorldEvent } from './types';
import { makeRng, type Rng } from './rng';
import { isDestroyed } from './company';
import { resolveFire, type FireResult } from './combat';
import { stepMovement } from './movement';

export const SIM_DT = 0.5; // game-seconds per tick

export interface WorldBounds {
  width: number;
  height: number;
}

export class World {
  companies: Company[] = [];
  /** game time in seconds since scenario start */
  time = 0;
  bounds: WorldBounds;
  rng: Rng;
  /** fire events from the most recent tick (for tracers) */
  fireEvents: FireEvent[] = [];
  events: WorldEvent[] = [];

  constructor(bounds: WorldBounds, seed = 1) {
    this.bounds = bounds;
    this.rng = makeRng(seed);
  }

  alive(side?: Side): Company[] {
    return this.companies.filter((c) => !c.destroyed && (!side || c.side === side));
  }

  enemiesOf(side: Side): Company[] {
    return this.alive(side === 'player' ? 'enemy' : 'player');
  }

  tick(): void {
    const dt = SIM_DT;
    this.time += dt;

    const playerUnits = this.alive('player');
    const enemyUnits = this.alive('enemy');

    for (const c of playerUnits) stepMovement(c, enemyUnits, dt);
    for (const c of enemyUnits) stepMovement(c, playerUnits, dt);

    const result: FireResult = { events: [], firedCompanyIds: new Set() };
    // Fire resolves against start-of-tick rosters; both sides shoot "simultaneously".
    for (const c of playerUnits) resolveFire(c, enemyUnits, dt, this.rng, result);
    for (const c of enemyUnits) resolveFire(c, playerUnits, dt, this.rng, result);
    this.fireEvents = result.events;

    for (const c of this.companies) {
      if (!c.destroyed && isDestroyed(c)) {
        c.destroyed = true;
        this.events.push({
          time: this.time,
          text: `${c.side === 'player' ? 'Friendly' : 'Enemy'} ${c.name} destroyed`,
        });
      }
    }
  }

  /** Run n ticks headless (tests, fast-forward). */
  run(ticks: number): void {
    for (let i = 0; i < ticks; i++) this.tick();
  }
}
