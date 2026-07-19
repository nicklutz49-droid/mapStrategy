# FRONTLINE — Game Design Document

*A grimdark sci-fi frontline management game. Working title: **FRONTLINE** (repo: mapStrategy).*

---

## 1. Vision

You are the commander of a brigade holding a 10–20 km sector of a vast, static front in a
grimdark far-future war fought with WW1 logic: trenches, wire, artillery, gas-scarred
no-man's-land — but the shells are plasma, the cavalry are armored walkers, and the war has
lasted longer than anyone can remember.

The player manages **30–60 companies** in **slow real-time (with pause)** on a
**continuous 2D map**, issuing **direct orders per company**. Combat is resolved by a
**per-weapon-system simulation**: every company tracks its men and its individual weapons,
and losing a specific capability (your last AT launchers, your walker's main gun) changes
what that unit can do. The campaign is a **persistent front** that shifts over days of game
time, won by **capturing and holding territorial objectives**.

### Design pillars

1. **The front is the protagonist.** The line is drawn by where your companies actually
   stand. Quiet sectors and sudden crises emerge from the sim, not from scripts.
2. **Companies are people and equipment, not hit-point bars.** 120 riflemen, 6 machine
   guns, 2 AT launchers — each tracked. Attrition degrades *capabilities*, not just a number.
3. **Counters are hard and readable.** Rifles cannot hurt a walker. AT guns shred one.
   The armor/penetration table is the grammar of every tactical decision.
4. **Slow enough to command, fast enough to dread.** RTWP pacing: pause to plan, 1x to
   fight, 4x to endure the quiet. Wide fronts mean you can never watch everything.
5. **Grimdark WW1, not WW2.** Attacking prepared positions is costly. Entrenchment,
   artillery preparation, and breakthrough timing decide battles — élan alone gets
   companies annihilated.

---

## 2. Setting & Tone

Fictional grimdark sci-fi. Two human successor-states grind against each other on a dying
world. Both sides field the same *kinds* of forces (mirror unit system) but with distinct
**doctrine**:

- **Player faction — the Brigade:** combined-arms flexibility. Balanced roster, better
  coordination, scarcer manpower.
- **Enemy faction — the Enemy Army Group:** artillery-heavy attrition doctrine. More guns,
  more shells, more willingness to spend infantry; slower to maneuver.

Tone is conveyed through the map aesthetic (mud, craters, hazard zones, trench scars),
unit/place names, casualty reporting, and UI language ("Company effective strength: 43.
Requesting relief."). No cartoon heroics; victories are measured in meters and casualty
ratios.

---

## 3. Core Gameplay Loop

### 3.1 Moment-to-moment (seconds–minutes)

1. Watch the front: unit icons, tracer/impact feedback, intel ghosts across no-man's-land.
2. Pause (or slow) when something demands attention.
3. Issue company orders: move, attack, dig in, hold fire, withdraw, bombard.
4. Resume; the per-weapon sim resolves fire, suppression is implied by casualties, lines
   bend or hold.

### 3.2 Operational loop (tens of minutes)

- Rotate mauled companies out of the line; commit reserves to threatened sectors.
- Spend requisition on replacements, weapons, and new companies.
- Push: pick a sector, mass artillery and armor, breach, then hold the new line.

### 3.3 Campaign loop (hours of play / days of game time)

- The front shifts. Objectives change hands. Requisition income follows territory.
- Win by holding the majority of named objectives (see §9). Lose by losing your own.

---

## 4. Time & Pacing

- **Real-time with pause.** Speeds: **pause / 1x / 2x / 4x**.
- Game-time scale: ~1 real second = ~5 game seconds at 1x (tunable). A deliberate assault
  on a trench line should take 5–15 real minutes at 1x; a campaign day passes in roughly
  20–40 real minutes at mixed speeds.
- Orders can be issued while paused (this is the expected way to coordinate a multi-company
  attack).
- Simulation runs on a **fixed timestep** (e.g., 10 ticks/game-second equivalent),
  decoupled from rendering, so speed controls just multiply ticks per frame.

---

## 5. The Map

- **Continuous 2D space** (no grid). Coordinates in meters. Playable sector ≈
  **20 km wide × 10 km deep** with the front running across the width.
- **Terrain types** (per-region polygons or a coarse raster underneath the continuous
  space): open ground, forest, urban/ruins, marsh, river (crossable at bridges/fords),
  roads, craterfield, hazard zones (see below).
- Terrain affects: movement speed, cover (incoming damage modifier), concealment (spotting
  range modifier), entrenchment speed.
- **Elevation** — v1: none (flat). v2 candidate: coarse heightfield affecting line of
  sight and artillery observation.
- **Hazard zones:** persistent map areas created by exotic bombardment (chem/plasma
  residue). Damage over time to infantry without protection; vehicles/walkers largely
  immune. Decay over game-hours. (These come with the artillery system even though wider
  chemical-warfare mechanics are deferred — see §13.)
- **The frontline** is emergent: computed and rendered as the boundary between
  zones of control (Voronoi-ish influence from each side's positions), updated
  continuously. It is a *display and control-surface* concept, not a physics object.

---

## 6. Units — Companies

The atomic commandable unit is the **company**. A company has:

### 6.1 Identity & state

| Field | Notes |
|---|---|
| Name / parent battalion | e.g., "3rd Company, II Battalion" — grouping for selection & flavor |
| Type | see roster below |
| Personnel | current / authorized (e.g., 112/120) |
| Weapons inventory | list of (weapon type, count, crews) — see §7 |
| Vehicles | for mech/armored/walker companies: (vehicle type, count, per-vehicle HP) |
| Armor tier | per vehicle type; infantry are tier 0 (see §8) |
| Position, destination, order | continuous coords; one active order + small queue |
| Stance | Defend / Dig-in / Advance / Assault / Screen / Withdraw / Hold-fire |
| Entrenchment level | 0–3, position-bound (see §10) |
| Experience | Green / Regular / Veteran — accuracy & rate-of-fire modifiers |
| Sight range | spotting radius, modified by terrain & stance |

Personnel losses reduce weapon crews: each weapon type requires crew; when personnel drop
below crew requirements (worst-wounded-first allocation), excess weapons fall silent and
can eventually be abandoned on withdrawal.

### 6.2 Company roster (v1)

**Infantry (foot, ~4 km/h cross-country):**

| Company | Personnel | Core weapons | Role |
|---|---|---|---|
| **Rifle Company** | 120 | 110 las-rifles, 6 GPMGs, 4 rifle-grenade/light-AT | Line holding, cheap, ubiquitous |
| **Heavy Weapons Company** | 80 | 12 HMGs, 6 mortars (81mm-class) | Fire support, defense anchor |
| **AT Company** | 60 | 12 AT launchers (man-portable), 4 towed AT guns | Armor counter; fragile vs infantry |
| **Assault/Engineer Company** | 100 | 90 carbines, 12 flame/breach charges, demo kit | Trench assault, digs/breaches fortifications fastest |
| **Recon Company** | 60 | 55 carbines, high sight range, stealth bonus | Intel, screening, spotting for artillery |

**Motorized/Mechanized (15–30 km/h road):**

| Company | Composition | Role |
|---|---|---|
| **Mechanized Infantry Company** | 100 men + 12 APCs (tier 1 armor, autocannon each) | Mobile reserve, rapid plug/exploit |
| **Armored Company** | 10 tanks (tier 2 armor, main gun pen 3, coax MG) | Breakthrough, counterattack |
| **Artillery Battery** | 6 guns (120mm-class), min range, indirect fire, ammo-limited barrages | Preparation, interdiction, defensive fires |

**Super-heavy (the sci-fi centerpiece):**

| Company | Composition | Role |
|---|---|---|
| **Walker Company** | 4 walkers (tier 3 armor; each: heavy cannon pen 4 + 2 secondary MGs) | Breakthrough monster; near-immune to small arms; killed by massed AT, artillery concentration, or enemy walkers |
| **Super-heavy Walker** *(rare, campaign asset)* | 1 titan-class (tier 4; multiple weapon mounts tracked individually) | One per campaign act, either side. A crisis when theirs appears; an event when yours does |

Walker weapon mounts are individually damageable: a walker can lose its main gun and
become a shambling MG platform, or lose legs (mobility kill) and become a pillbox.

### 6.3 Orders & stances

- **Move / Advance** (bounded speed, uses roads when faster), **Assault** (close to
  contact, engineers breach), **Defend** (hold, fire at will), **Dig In** (defend +
  build entrenchment), **Screen** (fire and fall back by bounds — recon/mech),
  **Withdraw** (disengage toward rear; risk of abandoning heavy weapons),
  **Hold Fire** (ambush discipline; big first-volley accuracy bonus),
  **Bombard** (artillery: area target, shell count, fire mission types).
- Multi-select and battalion-level select exist for convenience (drag a line: companies
  distribute along it), but all behavior is per-company — no battalion AI in v1.

---

## 7. Weapons — the Simulation Core

Every weapon **type** is data (content, not code):

| Stat | Meaning |
|---|---|
| `range` | max effective range (m) |
| `accuracy` | base hit chance at half range; falls off with distance |
| `rof` | shots (or bursts) per game-minute |
| `damage` | casualties/HP per hit (vs soft targets) |
| `penetration` | armor tier it defeats (0–4) |
| `crew` | personnel required to operate |
| `targeting` | direct / indirect; anti-soft, anti-armor, or dual |
| `ammoCost` | reserved for the future supply system (§13); v1: artillery has per-battery magazine only |

**Resolution (per tick, per engaged company pair):** each weapon group (type × count ×
crewed) selects the best valid target company in range (AT prioritizes armor, MGs
prioritize infantry), rolls hits from `accuracy` (modified by range band, cover,
entrenchment, experience, movement), applies §8 armor gate, converts damage to personnel
casualties or vehicle HP. Losses immediately shrink the *target's* future output
(fewer rifles firing) and may un-crew its weapons.

Aggregation for performance: weapons resolve as *groups*, not individual bullets —
"6 GPMGs firing" is one roll set. With ≤120 companies on-map and ~5 weapon groups each,
this is trivially fast in TypeScript.

**Illustrative v1 weapon table (balance starting point):**

| Weapon | Range | Pen | vs soft dmg | Notes |
|---|---|---|---|---|
| Las-rifle | 400 | 0 | low | mass fire |
| GPMG | 800 | 0 | high | suppressive volume |
| HMG | 1200 | 1 | high | shreds APCs |
| Man-portable AT | 500 | 2 | poor | tank killer |
| Towed AT gun | 1500 | 3 | poor | walker killer, immobile-ish |
| Autocannon (APC) | 1000 | 1 | good | dual purpose |
| Tank main gun | 1800 | 3 | good | |
| Walker heavy cannon | 2000 | 4 | good | |
| Mortar 81mm | 3000 | 0* | good | indirect; *pen 1 vs top armor |
| Artillery 120mm | 8000 | 2 | very high | indirect; entrenchment digger |

---

## 8. Armor & Penetration

**Hard tier gate** — the grammar of counters:

- Tiers: **0** none (infantry) · **1** light (APC) · **2** medium (tank) ·
  **3** heavy (walker) · **4** super-heavy (titan).
- `pen > armor`: full damage. `pen == armor`: **50%** damage. `pen == armor − 1`: **10%**
  (tracks/optics/mounts — this is how mass fire eventually mobility-kills, slowly).
  `pen ≤ armor − 2`: **zero**. No exceptions — readability over realism.
- Vehicles have HP per hull; destroyed hulls are gone (walker/vehicle losses are
  requisition-expensive). Damaged subsystems (walker mounts, mobility) roll on
  penetrating hits.
- Facing/locational armor: **explicitly out of scope for v1** (revisit only if armor
  play feels flat).

---

## 8b. Zone of Control, Flanking & Encirclement

Every company projects a **zone of control** — an influence field (~500 m radius,
scaled by remaining strength; walkers and armor project more) accumulated on a coarse
grid. Cells are player-controlled, enemy-controlled, or contested; the rendered
frontline band is the boundary between them, so the "front" on the map is literally
the edge of your army's control.

Envelopment states, recomputed continuously:

| State | Trigger | Effect |
|---|---|---|
| **Flanked** | Enemies within ~900 m press from directions spanning ≥160° | Takes **+30%** damage, own accuracy **−15%** |
| **Surrounded / cut off** | No path from the company's cell to its own rear map edge through non-enemy-controlled cells | Takes **+60%** damage, own accuracy **−30%** |

Envelopment multiplies straight through terrain cover and entrenchment — a trench
line that gets flanked stops protecting. This makes breakthroughs matter: punching a
hole and pushing through it collapses the defense on either side of the breach, and
overextended spearheads risk being pinched off and destroyed in a pocket. (When the
supply system arrives in v2, being cut off will also starve ammunition.)

---

## 9. Campaign — Persistent Front & Victory

- One continuous campaign map (the 20×10 km sector). Time flows in game-days; the front
  persists and shifts. No separate strategic layer.
- **Victory: territorial objectives.** ~7 named objectives on the map (ruined city, rail
  junction, fortress hill, refinery...). Campaign victory = hold **5+** objectives
  continuously for a full game-day, or take the enemy's final anchor objective. Defeat
  mirror-image.
- Objectives also pay **requisition** (see below), so territory is both means and end.
- **Requisition economy:** steady base income + per-objective income, paid per game-hour.
  Spend on: personnel replacements (cheap), weapon replacements (moderate), vehicles
  (expensive), new companies (very expensive, arrive at map edge rear), artillery
  resupply, one-per-act super-heavy walker (campaign splurge).
  Replacements flow to companies **withdrawn from contact** — you must rotate units out
  to refit them, which is the operational rhythm of the whole game.
- **Enemy AI (campaign brain):** evaluates the front, accumulates its own requisition on
  the same rules, and runs an attrition-artillery doctrine: long preparatory barrages,
  massed infantry pushes on 1–2 sectors, armor/walkers committed only after a breach.
  Escalates pressure on sectors where it senses weakness (casualty ratios, thin lines).

---

## 10. Entrenchment & Fortification

Position-bound (dug into the *ground*, not the unit — abandon the trench, lose the level):

| Level | Name | Time to reach (rifle co.) | Effect |
|---|---|---|---|
| 0 | Open | — | none |
| 1 | Foxholes | ~1 game-hour | −25% incoming small-arms/frag damage |
| 2 | Trenches | ~6 game-hours | −50% incoming, +concealment, connects laterally to adjacent trench positions |
| 3 | Fortified line | ~24 game-hours (engineers required) | −70% incoming, wire (slows assaulting infantry to a crawl in front of the line), shelters (−artillery damage) |

- Engineers dig ~3× faster and are required for level 3.
- Artillery degrades entrenchment (the counter); breaching wire is the assault/engineer
  company's job.
- The starting front is pre-scarred with old trench networks both sides can occupy —
  instant WW1 texture and a reason the line is where it is.

---

## 11. Fog of War & Intel

- **Line-of-sight fog:** you see what your companies see (sight radius × terrain
  concealment × stance; recon sees furthest).
- **Intel decay:** spotted enemy companies leave a **ghost marker** (type + estimated
  strength + timestamp) that ages visibly and fades over ~a game-hour. The map across
  no-man's-land is a mosaic of stale guesses — massing for an enemy push looks like
  ghosts thickening.
- Artillery fired at unspotted areas is blind (area effect only, no target refinement).
  Recon and forward positions are therefore the artillery player's real ammunition.
- Enemy AI is subject to the same spotting rules against the player.

---

## 12. Presentation & UX

- **Look:** styled tactical map — dark, muddy, grimdark cartography. Terrain as textured
  fills, trench scars, crater stippling, hazard zones as sickly overlays. Units as clean
  **icons/counters**: type glyph, strength pips, entrenchment marks, stance tint.
  Faction color split (player cool tones vs enemy hot tones). Frontline rendered as a
  ragged contested band, not a crisp line.
- **Zoom levels:** close (company detail labels) ↔ operational (icons shrink to NATO-ish
  chits, battalion groupings emphasized). Smooth pan/zoom is the primary camera.
- **Company inspector panel:** the money UI — personnel bar, weapon inventory with live
  counts ("GPMG 4/6 — 2 uncrewed"), vehicle list with HP, entrenchment, experience,
  current order.
- **Feedback:** muzzle/impact flickers, artillery plumes, casualty ticker, event feed
  ("2nd Company reports armor, sector E"). Click event → jump camera.
- Rendering: Canvas2D first (fast to build, sufficient for icons at this scale); the
  renderer sits behind an interface so WebGL (or a sprite layer) can replace it later
  without touching the sim.

---

## 13. Deferred Systems (explicit non-goals for v1, designed-for)

Recorded so v1 architecture leaves room:

1. **Ammunition & supply lines** — weapon defs already carry `ammoCost`; depots/routes
   would make encirclement lethal. Strong v2 candidate.
2. **Morale, suppression & fatigue** — v1 companies fight to the last (grimdark-
   appropriate); a morale layer would add routs and rotation pressure.
3. **Chemical/exotic strikes as a player tool & off-map fire support** — v1 keeps hazard
   zones from heavy artillery only.
4. **Elevation & true LOS terrain masking.**
5. **Facing/locational armor.**
6. **Command delay / order propagation.**

---

## 14. Technical Architecture (TypeScript, browser)

```
/src
  /sim        — pure, deterministic simulation. No DOM, no rendering.
    world.ts        — entity store, spatial index (uniform grid buckets)
    company.ts      — company state, personnel/weapon/vehicle bookkeeping
    weapons.ts      — weapon defs (data) + fire resolution
    combat.ts       — targeting, range bands, armor gate, damage application
    movement.ts     — orders, pathing over terrain costs (flow toward destination)
    entrench.ts     — dig progress, fortification effects
    fog.ts          — spotting, ghost markers, intel decay
    campaign.ts     — clock, requisition, objectives, victory
    ai/             — enemy campaign brain + company-level tactical behaviors
  /render     — Canvas2D map renderer behind an interface (map, icons, fx, fog)
  /ui         — selection, orders, inspector panel, event feed, time controls
  /data       — unit roster, weapon tables, map definition (JSON/TS data)
  main.ts     — game loop: fixed-timestep sim ticks × speed, render per frame
```

- **Determinism:** seeded RNG, fixed timestep — enables replays, debugging, and future
  save-states as (seed + order log) or plain state snapshots.
- **Performance envelope:** ~120 companies × ~5 weapon groups, 10 ticks/s — thousands of
  cheap operations per tick; no optimization heroics needed. Spatial grid keeps
  range/spotting queries O(local).
- **No engine/framework for the sim**; UI may use lightweight reactive helpers or plain
  DOM. Vite for dev/build, Vitest for sim tests (combat math is highly unit-testable).

---

## 15. Milestones

1. **M1 — Combat core (headless+debug view):** companies, weapon resolution, armor
   gate, movement on flat terrain, RTWP loop. *Test: rifle co. vs rifle co.; AT co.
   deletes an armored co.; rifles bounce off a walker.*
2. **M2 — The front:** terrain effects, entrenchment, fog + intel ghosts, frontline
   rendering, full order set, 20-company skirmish that *feels* like a front.
3. **M3 — Fight the AI:** enemy tactical behaviors + campaign brain, artillery &
   indirect fire, hazard zones, walkers with subsystem damage.
4. **M4 — Campaign:** persistent time, requisition, replacements & rotation,
   objectives, victory/defeat, save/load.
5. **M5 — Grimdark polish:** map aesthetic pass, inspector/UX polish, event feed,
   audio stubs, balancing pass across the roster.
