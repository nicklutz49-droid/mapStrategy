# FRONTLINE (mapStrategy)

A grimdark sci-fi frontline management game: WW1-style attritional warfare with
lasguns and war walkers. You command a brigade of companies in slow real-time
(with pause) on a continuous 2D map. Every company tracks its individual men and
weapons — casualties silence specific guns, and armor counters are absolute.

Full design: [DESIGN.md](DESIGN.md).

## Play it

**Just open [`frontline.html`](frontline.html) in any browser.** It's the whole
game in a single self-contained file — no install, no server.

## Develop it

```sh
npm install
npm run dev     # live-reload dev server
npm test        # combat-sim unit tests (armor gate, crew allocation, acceptance fights)
npm run build   # typecheck + single-file build (then: cp dist/index.html frontline.html)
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

## Status — Milestone 2: The front

M1 (combat core): per-weapon-system combat resolution, armor/penetration tier
gate, crew allocation (heavy weapons manned first), vehicle hull tracking,
attack-move with stop-to-fight, RTWP fixed-timestep loop, deterministic seeded
sim, canvas map renderer with tracers, drag-select + orders, company inspector.

M2 (the front): **zone of control** — every company projects an influence field;
the frontline band on the map is the emergent boundary between them.
**Flanking & encirclement** — units attacked from a wide arc are FLANKED
(+30% damage taken, −15% accuracy); units with no zone-of-control path back to
their own rear are CUT OFF (+60% / −30%), and envelopment bypasses cover and
entrenchment. **Entrenchment** — dig-in stance progresses foxholes → trenches →
fortified; moving abandons the works. **Terrain** — forests/ruins/marsh with
speed, cover, and concealment effects. **Fog of war** — line-of-sight spotting,
muzzle-flash reveals, and decaying last-known-position ghost markers.
Stance controls (Defend / Dig In / Hold Fire) in the inspector.

Next (M3, per DESIGN.md §15): enemy tactical AI + campaign brain, artillery
fire missions and hazard zones, walker subsystem damage.
