import type { Company, Side } from './types';
import { strengthFraction, typeDef } from './company';
import type { WorldBounds } from './world';

/** Radius (m) of the control field a full-strength company projects. */
export const CONTROL_RADIUS = 500;
/** Influence below this is treated as no presence at all. */
const PRESENCE_EPS = 0.03;
/** |player - enemy| influence must exceed this for a cell to be "controlled". */
const CONTROL_EPS = 0.08;

/**
 * Zone-of-control field on a coarse grid.
 *
 * Every company projects influence in a radius around it, scaled by its
 * remaining strength. Cells are player-controlled, enemy-controlled, or
 * contested/empty. Two derived products drive gameplay:
 *  - the rendered frontline band (boundary between controlled areas)
 *  - encirclement: a company whose cell has no path to its own rear map
 *    edge through non-enemy-controlled cells is SURROUNDED.
 */
export class ControlGrid {
  readonly cell: number;
  readonly cols: number;
  readonly rows: number;
  playerInf: Float32Array;
  enemyInf: Float32Array;
  /** 1 = player, -1 = enemy, 0 = contested or empty */
  control: Int8Array;
  /** per-side reachability from own rear edge (1 = connected) */
  reach: Record<Side, Uint8Array>;

  constructor(bounds: WorldBounds, cell = 250) {
    this.cell = cell;
    this.cols = Math.ceil(bounds.width / cell);
    this.rows = Math.ceil(bounds.height / cell);
    const n = this.cols * this.rows;
    this.playerInf = new Float32Array(n);
    this.enemyInf = new Float32Array(n);
    this.control = new Int8Array(n);
    this.reach = { player: new Uint8Array(n), enemy: new Uint8Array(n) };
  }

  idx(cx: number, cy: number): number {
    return cy * this.cols + cx;
  }

  cellOf(x: number, y: number): number {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cell)));
    const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cell)));
    return this.idx(cx, cy);
  }

  update(companies: Company[]): void {
    this.playerInf.fill(0);
    this.enemyInf.fill(0);

    for (const c of companies) {
      if (c.destroyed) continue;
      const w = strengthFraction(c) * (typeDef(c).controlWeight ?? 1);
      if (w <= 0) continue;
      const field = c.side === 'player' ? this.playerInf : this.enemyInf;
      const r = CONTROL_RADIUS;
      const minCx = Math.max(0, Math.floor((c.x - r) / this.cell));
      const maxCx = Math.min(this.cols - 1, Math.floor((c.x + r) / this.cell));
      const minCy = Math.max(0, Math.floor((c.y - r) / this.cell));
      const maxCy = Math.min(this.rows - 1, Math.floor((c.y + r) / this.cell));
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const px = (cx + 0.5) * this.cell;
          const py = (cy + 0.5) * this.cell;
          const d = Math.hypot(px - c.x, py - c.y);
          if (d < r) field[this.idx(cx, cy)] += w * (1 - d / r);
        }
      }
    }

    for (let i = 0; i < this.control.length; i++) {
      const diff = this.playerInf[i] - this.enemyInf[i];
      this.control[i] = diff > CONTROL_EPS ? 1 : diff < -CONTROL_EPS ? -1 : 0;
    }

    this.floodFromRear('player');
    this.floodFromRear('enemy');
  }

  /**
   * BFS from the side's rear map edge (player: west column, enemy: east)
   * through cells not controlled by the opponent.
   */
  private floodFromRear(side: Side): void {
    const reach = this.reach[side];
    reach.fill(0);
    const blocked = side === 'player' ? -1 : 1;
    const queue: number[] = [];
    const rearCx = side === 'player' ? 0 : this.cols - 1;
    for (let cy = 0; cy < this.rows; cy++) {
      const i = this.idx(rearCx, cy);
      if (this.control[i] !== blocked) {
        reach[i] = 1;
        queue.push(i);
      }
    }
    while (queue.length > 0) {
      const i = queue.pop()!;
      const cx = i % this.cols;
      const cy = (i / this.cols) | 0;
      for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]] as const) {
        if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows) continue;
        const ni = this.idx(nx, ny);
        if (reach[ni] === 0 && this.control[ni] !== blocked) {
          reach[ni] = 1;
          queue.push(ni);
        }
      }
    }
  }

  isCutOff(c: Company): boolean {
    return this.reach[c.side][this.cellOf(c.x, c.y)] === 0;
  }

  /** True if either side projects real influence here (for front rendering). */
  isContested(i: number): boolean {
    return (
      this.control[i] === 0 &&
      this.playerInf[i] > PRESENCE_EPS &&
      this.enemyInf[i] > PRESENCE_EPS
    );
  }
}
