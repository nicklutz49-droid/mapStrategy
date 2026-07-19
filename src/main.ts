import { createDemoScenario } from './sim/scenario';
import { SIM_DT } from './sim/world';
import { Renderer } from './render/renderer';
import { setupInput, type InputState } from './ui/input';
import { formatTime, renderEvents, renderPanel } from './ui/panel';

/** Game-seconds that pass per real second at 1x. */
const TIME_COMPRESSION = 5;

const world = createDemoScenario();
// debug/testing handle
(window as unknown as { __world: unknown }).__world = world;

const canvas = document.getElementById('map') as HTMLCanvasElement;
const inspector = document.getElementById('inspector')!;
const eventsEl = document.getElementById('events')!;
const clockEl = document.getElementById('clock')!;
const pausedTag = document.getElementById('paused-tag')!;

function resize(): void {
  const wrap = canvas.parentElement!;
  canvas.width = wrap.clientWidth;
  canvas.height = wrap.clientHeight;
}
window.addEventListener('resize', resize);
resize();

const renderer = new Renderer(canvas, world);
const input: InputState = { selected: new Set(), dragRect: null };
const { panTick } = setupInput(canvas, world, renderer.camera, input, () => {
  panelDirty = true;
});

// stance buttons in the inspector apply to the whole selection
inspector.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-stance]');
  if (!btn) return;
  const stance = btn.dataset.stance as 'defend' | 'digin' | 'holdfire';
  for (const c of world.alive('player')) {
    if (!input.selected.has(c.id)) continue;
    c.stance = stance;
    c.order = null; // all three stances hold position
  }
  panelDirty = true;
});

// --- RTWP time control ---
let speed = 1; // 0 = paused
function setSpeed(s: number): void {
  speed = s;
  pausedTag.hidden = s !== 0;
  for (const v of [0, 1, 2, 4]) {
    document.getElementById(`spd-${v}`)!.classList.toggle('active', v === s);
  }
}
for (const v of [0, 1, 2, 4]) {
  document.getElementById(`spd-${v}`)!.addEventListener('click', () => setSpeed(v));
}
window.addEventListener('keydown', (e) => {
  if (e.key === ' ') {
    e.preventDefault();
    setSpeed(speed === 0 ? 1 : 0);
  } else if (e.key === '1') setSpeed(1);
  else if (e.key === '2') setSpeed(2);
  else if (e.key === '3') setSpeed(4);
});

// --- main loop: fixed-timestep sim, per-frame render ---
let gameSecondsOwed = 0;
let last = performance.now();
let panelDirty = true;
let panelTimer = 0;

function frame(now: number): void {
  const realDt = Math.min(0.1, (now - last) / 1000);
  last = now;

  gameSecondsOwed += realDt * TIME_COMPRESSION * speed;
  let ticks = 0;
  while (gameSecondsOwed >= SIM_DT && ticks < 200) {
    world.tick();
    renderer.addFireEvents(world.fireEvents);
    gameSecondsOwed -= SIM_DT;
    ticks++;
  }
  if (ticks > 0) panelDirty = true;

  panTick(realDt);
  renderer.draw(world, input.selected, input.dragRect, realDt);

  clockEl.textContent = formatTime(world.time);
  panelTimer += realDt;
  if (panelDirty && panelTimer > 0.2) {
    renderPanel(inspector, world, input.selected);
    renderEvents(eventsEl, world);
    panelDirty = false;
    panelTimer = 0;
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
