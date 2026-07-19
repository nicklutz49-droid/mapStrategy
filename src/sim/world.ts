import type { Company, FireEvent, Side, WorldEvent } from './types';
import { makeRng, type Rng } from './rng';
import { isDestroyed } from './company';
import { resolveFire, type CombatContext, type FireResult } from './combat';
import { stepMovement } from './movement';
import { stepEntrench } from './entrench';
import type { TerrainFeature } from './terrain';
import { ControlGrid } from './control';
import { computeFlankStatus } from './flank';
import { FogState } from './fog';

export const SIM_DT = 0.5; // game-seconds per tick

/** Control field + envelopment are refreshed every N ticks (they change slowly). */
const CONTROL_UPDATE_TICKS = 4;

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
  features: TerrainFeature[] = [];
  fog = new FogState();
  grid: ControlGrid;
  /** fire events from the most recent tick (for tracers) */
  fireEvents: FireEvent[] = [];
  events: WorldEvent[] = [];
  private tickCount = 0;

  constructor(bounds: WorldBounds, seed = 1) {
    this.bounds = bounds;
    this.rng = makeRng(seed);
    this.grid = new ControlGrid(bounds);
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
    this.tickCount++;

    const playerUnits = this.alive('player');
    const enemyUnits = this.alive('enemy');

    // Intel first: who can currently see whom (last tick's positions).
    this.fog.update(playerUnits, enemyUnits, this.features, this.time);
    const playerSees = this.fog.visibleTo('player', enemyUnits);
    const enemySees = this.fog.visibleTo('enemy', playerUnits);

    for (const c of playerUnits) stepMovement(c, playerSees, this.features, dt);
    for (const c of enemyUnits) stepMovement(c, enemySees, this.features, dt);
    for (const c of playerUnits) stepEntrench(c, dt);
    for (const c of enemyUnits) stepEntrench(c, dt);

    // Zone of control + envelopment (throttled: the field moves slowly).
    if (this.tickCount % CONTROL_UPDATE_TICKS === 1) {
      this.grid.update(this.companies);
      for (const c of playerUnits) {
        c.flank = computeFlankStatus(c, enemyUnits, this.grid.isCutOff(c));
      }
      for (const c of enemyUnits) {
        c.flank = computeFlankStatus(c, playerUnits, this.grid.isCutOff(c));
      }
    }

    const ctx: CombatContext = { features: this.features, time: this.time };
    const result: FireResult = { events: [], firedCompanyIds: new Set() };
    // Fire resolves against start-of-tick rosters; both sides shoot "simultaneously".
    for (const c of playerUnits) resolveFire(c, playerSees, dt, this.rng, result, ctx);
    for (const c of enemyUnits) resolveFire(c, enemySees, dt, this.rng, result, ctx);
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
