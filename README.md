# FRONTLINE (mapStrategy)

A grimdark sci-fi frontline management game: WW1-style attritional warfare with
lasguns and war walkers. You command a brigade of companies in slow real-time
(with pause) on a continuous 2D map. Every company tracks its individual men and
weapons — casualties silence specific guns, and armor counters are absolute.

Full design: [DESIGN.md](DESIGN.md).

## Run it

```sh
npm install
npm run dev     # open the printed localhost URL
```

```sh
npm test        # combat-sim unit tests (armor gate, crew allocation, acceptance fights)
npm run build   # typecheck + production build
```

## Controls

| Input | Action |
|---|---|
| Left click / drag | Select your companies (shift = add) |
| Right click | Move order (attack-move) for selection |
| Space | Pause / resume |
| 1 / 2 / 3 | Speed 1x / 2x / 4x |
| Wheel | Zoom at cursor |
| WASD / arrows / middle-drag | Pan |

## Status — Milestone 1: Combat core

Implemented: per-weapon-system combat resolution, armor/penetration tier gate,
crew allocation (heavy weapons manned first), vehicle hull tracking, attack-move
with stop-to-fight, RTWP fixed-timestep loop, deterministic seeded sim, canvas
map renderer with tracers, drag-select + orders, company inspector, event feed,
and a demo scenario: your brigade holds a line against an enemy assault wave
(infantry, armor, and a walker company).

Next (M2, per DESIGN.md §15): terrain effects, entrenchment, fog of war with
intel ghosts, frontline rendering, fuller order set.
