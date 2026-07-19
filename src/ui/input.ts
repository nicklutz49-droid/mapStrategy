import type { World } from '../sim/world';
import type { Camera } from '../render/camera';
import { dist } from '../sim/company';

export interface InputState {
  selected: Set<number>;
  /** live drag-select rect in screen px [x0,y0,x1,y1], or null */
  dragRect: number[] | null;
}

/**
 * Mouse/keyboard bindings:
 *  - left click / drag: select own companies
 *  - right click: move order for selection (formation offsets preserved)
 *  - wheel: zoom at cursor; middle-drag or WASD/arrows: pan
 */
export function setupInput(
  canvas: HTMLCanvasElement,
  world: World,
  camera: Camera,
  state: InputState,
  onSelectionChange: () => void,
): { panTick: (realDt: number) => void } {
  let dragStart: { x: number; y: number } | null = null;
  let panning = false;
  let lastPan = { x: 0, y: 0 };
  const keys = new Set<string>();

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (e.button === 0) {
      dragStart = { x: sx, y: sy };
      state.dragRect = null;
    } else if (e.button === 1) {
      panning = true;
      lastPan = { x: sx, y: sy };
      e.preventDefault();
    } else if (e.button === 2) {
      issueMoveOrder(world, camera, canvas, state, sx, sy);
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (dragStart && (Math.abs(sx - dragStart.x) > 4 || Math.abs(sy - dragStart.y) > 4)) {
      state.dragRect = [dragStart.x, dragStart.y, sx, sy];
    }
    if (panning) {
      camera.x -= (sx - lastPan.x) / camera.scale;
      camera.y -= (sy - lastPan.y) / camera.scale;
      lastPan = { x: sx, y: sy };
    }
  });

  canvas.addEventListener('mouseup', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (e.button === 1) panning = false;
    if (e.button !== 0) return;

    if (state.dragRect) {
      const [x0, y0, x1, y1] = state.dragRect;
      const wx0 = camera.toWorldX(Math.min(x0, x1), canvas.width);
      const wy0 = camera.toWorldY(Math.min(y0, y1), canvas.height);
      const wx1 = camera.toWorldX(Math.max(x0, x1), canvas.width);
      const wy1 = camera.toWorldY(Math.max(y0, y1), canvas.height);
      if (!e.shiftKey) state.selected.clear();
      for (const c of world.alive('player')) {
        if (c.x >= wx0 && c.x <= wx1 && c.y >= wy0 && c.y <= wy1) state.selected.add(c.id);
      }
    } else if (dragStart) {
      const wx = camera.toWorldX(sx, canvas.width);
      const wy = camera.toWorldY(sy, canvas.height);
      const clickRadius = 16 / camera.scale;
      let best: number | null = null;
      let bestD = clickRadius;
      for (const c of world.alive('player')) {
        const d = dist(c.x, c.y, wx, wy);
        if (d < bestD) {
          bestD = d;
          best = c.id;
        }
      }
      if (!e.shiftKey) state.selected.clear();
      if (best !== null) state.selected.add(best);
    }
    dragStart = null;
    state.dragRect = null;
    onSelectionChange();
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    camera.zoomAt(
      e.deltaY < 0 ? 1.15 : 1 / 1.15,
      e.clientX - rect.left,
      e.clientY - rect.top,
      canvas.width,
      canvas.height,
    );
  }, { passive: false });

  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  const panTick = (realDt: number) => {
    const px = 600 * realDt; // px/s
    if (keys.has('a') || keys.has('arrowleft')) camera.x -= px / camera.scale;
    if (keys.has('d') || keys.has('arrowright')) camera.x += px / camera.scale;
    if (keys.has('w') || keys.has('arrowup')) camera.y -= px / camera.scale;
    if (keys.has('s') || keys.has('arrowdown')) camera.y += px / camera.scale;
  };

  return { panTick };
}

function issueMoveOrder(
  world: World,
  camera: Camera,
  canvas: HTMLCanvasElement,
  state: InputState,
  sx: number,
  sy: number,
): void {
  const targets = world.alive('player').filter((c) => state.selected.has(c.id));
  if (targets.length === 0) return;
  const wx = camera.toWorldX(sx, canvas.width);
  const wy = camera.toWorldY(sy, canvas.height);

  // Preserve rough formation: offset each company from the group centroid, clamped.
  const cx = targets.reduce((s, c) => s + c.x, 0) / targets.length;
  const cy = targets.reduce((s, c) => s + c.y, 0) / targets.length;
  for (const c of targets) {
    const clamp = (v: number) => Math.max(-250, Math.min(250, v));
    c.order = { kind: 'move', x: wx + clamp(c.x - cx), y: wy + clamp(c.y - cy) };
    c.stance = 'advance';
  }
}
