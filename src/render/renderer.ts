import type { World } from '../sim/world';
import type { Company, FireEvent } from '../sim/types';
import { aliveVehicles, strengthFraction, typeDef } from '../sim/company';
import { COMPANY_TYPES } from '../data/companies';
import { GHOST_LIFETIME } from '../sim/fog';
import type { TerrainKind } from '../sim/terrain';
import { Camera } from './camera';

const COLORS = {
  bg: '#14161a',
  grid: '#1e2127',
  mud: '#191c1f',
  player: '#7fb4d9',
  playerDim: '#3d5a6e',
  enemy: '#d98f6a',
  enemyDim: '#6e4a38',
  selection: '#e8e3c8',
  tracerPlayer: 'rgba(160, 210, 255, 0.5)',
  tracerEnemy: 'rgba(255, 170, 120, 0.5)',
  dest: 'rgba(232, 227, 200, 0.35)',
  text: '#c9c4ad',
  controlPlayer: 'rgba(127, 180, 217, 0.05)',
  controlEnemy: 'rgba(217, 143, 106, 0.05)',
  contested: 'rgba(217, 190, 106, 0.06)',
  frontEdge: 'rgba(216, 95, 95, 0.45)',
  entrench: '#8a8560',
  flanked: '#e0a13c',
  surrounded: '#d95f5f',
};

const TERRAIN_FILL: Record<TerrainKind, string> = {
  open: 'transparent',
  forest: '#1b2418',
  ruins: '#25202a',
  marsh: '#1a2328',
};

interface Tracer {
  ev: FireEvent;
  age: number; // seconds of real time
}

const TRACER_LIFE = 0.35;

export class Renderer {
  camera: Camera;
  private tracers: Tracer[] = [];

  constructor(private canvas: HTMLCanvasElement, world: World) {
    this.camera = new Camera(
      world.bounds.width / 2 - 800,
      world.bounds.height / 2,
      0.12,
    );
  }

  /** Feed this tick's fire events (called once per sim tick, not per frame). */
  addFireEvents(events: FireEvent[]): void {
    for (const ev of events) {
      if (ev.hits > 0 || Math.random() < 0.3) this.tracers.push({ ev, age: 0 });
    }
  }

  draw(world: World, selected: Set<number>, dragRect: number[] | null, realDt: number): void {
    const ctx = this.canvas.getContext('2d')!;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    this.drawGround(ctx, world, w, h);
    this.drawControl(ctx, world, w, h);
    this.drawTracers(ctx, w, h, realDt);
    this.drawDestinations(ctx, world, selected, w, h);
    this.drawGhosts(ctx, world, w, h);
    const playerSees = world.fog.spotted.player;
    for (const c of world.companies) {
      if (c.destroyed) continue;
      if (c.side === 'enemy' && !playerSees.has(c.id)) continue;
      this.drawCompany(ctx, c, selected.has(c.id), w, h);
    }
    if (dragRect) {
      ctx.strokeStyle = COLORS.selection;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(
        dragRect[0], dragRect[1],
        dragRect[2] - dragRect[0], dragRect[3] - dragRect[1],
      );
      ctx.setLineDash([]);
    }
  }

  private drawGround(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
    const cam = this.camera;
    const x0 = cam.toScreenX(0, w);
    const y0 = cam.toScreenY(0, h);
    const x1 = cam.toScreenX(world.bounds.width, w);
    const y1 = cam.toScreenY(world.bounds.height, h);
    ctx.fillStyle = COLORS.mud;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

    // terrain features
    for (const f of world.features) {
      ctx.fillStyle = TERRAIN_FILL[f.kind];
      ctx.beginPath();
      ctx.arc(cam.toScreenX(f.x, w), cam.toScreenY(f.y, h), f.r * cam.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.stroke();
    }

    // 1 km grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = 0; gx <= world.bounds.width; gx += 1000) {
      const sx = cam.toScreenX(gx, w);
      ctx.moveTo(sx, y0);
      ctx.lineTo(sx, y1);
    }
    for (let gy = 0; gy <= world.bounds.height; gy += 1000) {
      const sy = cam.toScreenY(gy, h);
      ctx.moveTo(x0, sy);
      ctx.lineTo(x1, sy);
    }
    ctx.stroke();
  }

  /** Zone-of-control tint + the emergent frontline band. */
  private drawControl(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
    const cam = this.camera;
    const g = world.grid;
    const cell = g.cell;
    const cs = cell * cam.scale;

    for (let cy = 0; cy < g.rows; cy++) {
      for (let cx = 0; cx < g.cols; cx++) {
        const i = g.idx(cx, cy);
        const ctrl = g.control[i];
        let fill: string | null = null;
        if (ctrl === 1) fill = COLORS.controlPlayer;
        else if (ctrl === -1) fill = COLORS.controlEnemy;
        else if (g.isContested(i)) fill = COLORS.contested;
        if (!fill) continue;
        ctx.fillStyle = fill;
        ctx.fillRect(cam.toScreenX(cx * cell, w), cam.toScreenY(cy * cell, h), cs, cs);
      }
    }

    // front edge: player-controlled cells bordering enemy/contested ground
    ctx.strokeStyle = COLORS.frontEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let cy = 0; cy < g.rows; cy++) {
      for (let cx = 0; cx < g.cols; cx++) {
        const i = g.idx(cx, cy);
        if (g.control[i] !== 1) continue;
        const hostile = (ni: number) => g.control[ni] === -1 || g.isContested(ni);
        const sx = cam.toScreenX(cx * cell, w);
        const sy = cam.toScreenY(cy * cell, h);
        if (cx + 1 < g.cols && hostile(g.idx(cx + 1, cy))) {
          ctx.moveTo(sx + cs, sy);
          ctx.lineTo(sx + cs, sy + cs);
        }
        if (cx - 1 >= 0 && hostile(g.idx(cx - 1, cy))) {
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + cs);
        }
        if (cy + 1 < g.rows && hostile(g.idx(cx, cy + 1))) {
          ctx.moveTo(sx, sy + cs);
          ctx.lineTo(sx + cs, sy + cs);
        }
        if (cy - 1 >= 0 && hostile(g.idx(cx, cy - 1))) {
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + cs, sy);
        }
      }
    }
    ctx.stroke();
  }

  private drawTracers(ctx: CanvasRenderingContext2D, w: number, h: number, realDt: number): void {
    const cam = this.camera;
    this.tracers = this.tracers.filter((t) => (t.age += realDt) < TRACER_LIFE);
    for (const t of this.tracers) {
      const a = 1 - t.age / TRACER_LIFE;
      ctx.strokeStyle = t.ev.side === 'player' ? COLORS.tracerPlayer : COLORS.tracerEnemy;
      ctx.globalAlpha = a;
      ctx.lineWidth = t.ev.hits > 0 ? 1.5 : 0.8;
      ctx.beginPath();
      ctx.moveTo(cam.toScreenX(t.ev.fromX, w), cam.toScreenY(t.ev.fromY, h));
      ctx.lineTo(cam.toScreenX(t.ev.toX, w), cam.toScreenY(t.ev.toY, h));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawDestinations(
    ctx: CanvasRenderingContext2D,
    world: World,
    selected: Set<number>,
    w: number,
    h: number,
  ): void {
    const cam = this.camera;
    ctx.strokeStyle = COLORS.dest;
    ctx.setLineDash([5, 4]);
    for (const c of world.companies) {
      if (c.destroyed || !c.order || !selected.has(c.id)) continue;
      ctx.beginPath();
      ctx.moveTo(cam.toScreenX(c.x, w), cam.toScreenY(c.y, h));
      ctx.lineTo(cam.toScreenX(c.order.x, w), cam.toScreenY(c.order.y, h));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  /** Last-known enemy contacts: dashed outlines fading with intel age. */
  private drawGhosts(ctx: CanvasRenderingContext2D, world: World, w: number, h: number): void {
    const cam = this.camera;
    const size = 22;
    const half = size / 2;
    for (const g of world.fog.ghosts.player.values()) {
      const age = world.time - g.time;
      const alpha = Math.max(0.15, 1 - age / GHOST_LIFETIME) * 0.6;
      const sx = cam.toScreenX(g.x, w);
      const sy = cam.toScreenY(g.y, h);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = COLORS.enemyDim;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(sx - half, sy - half, size, size);
      ctx.setLineDash([]);
      ctx.fillStyle = COLORS.enemyDim;
      const glyph = COMPANY_TYPES[g.typeId].glyph;
      ctx.font = `bold ${glyph.length > 1 ? 9 : 11}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, sx, sy - 1);
      ctx.globalAlpha = 1;
    }
  }

  private drawCompany(
    ctx: CanvasRenderingContext2D,
    c: Company,
    isSelected: boolean,
    w: number,
    h: number,
  ): void {
    const cam = this.camera;
    const sx = cam.toScreenX(c.x, w);
    const sy = cam.toScreenY(c.y, h);
    if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) return;

    const def = typeDef(c);
    const size = 22;
    const half = size / 2;
    const main = c.side === 'player' ? COLORS.player : COLORS.enemy;
    const dim = c.side === 'player' ? COLORS.playerDim : COLORS.enemyDim;

    ctx.fillStyle = '#0e1013';
    ctx.strokeStyle = c.engaged ? main : dim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sx - half, sy - half, size, size, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = main;
    ctx.font = `bold ${def.glyph.length > 1 ? 9 : 11}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.glyph, sx, sy - 1);

    // strength bar
    const frac = strengthFraction(c);
    ctx.fillStyle = '#000';
    ctx.fillRect(sx - half, sy + half + 2, size, 3);
    ctx.fillStyle = frac > 0.5 ? main : '#d95f5f';
    ctx.fillRect(sx - half, sy + half + 2, size * frac, 3);

    // entrenchment ticks (left edge, one per level)
    if (c.entrenchLevel > 0) {
      ctx.strokeStyle = COLORS.entrench;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < c.entrenchLevel; i++) {
        ctx.moveTo(sx - half - 5, sy + half - 2 - i * 5);
        ctx.lineTo(sx - half - 2, sy + half - 2 - i * 5);
      }
      ctx.stroke();
    }

    // envelopment warning
    if (c.flank !== 'none') {
      ctx.strokeStyle = c.flank === 'surrounded' ? COLORS.surrounded : COLORS.flanked;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, half + 6, 0, Math.PI * 2);
      if (c.flank === 'flanked') ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // vehicle count
    const hulls = aliveVehicles(c);
    if (hulls > 0) {
      ctx.fillStyle = main;
      ctx.font = '8px monospace';
      ctx.fillText(String(hulls), sx + half + 6, sy - half + 4);
    }

    if (isSelected) {
      ctx.strokeStyle = COLORS.selection;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sx - half - 3, sy - half - 3, size + 6, size + 6, 4);
      ctx.stroke();
    }
  }
}

export { COLORS };
