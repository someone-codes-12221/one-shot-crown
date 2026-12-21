# ONE-SHOT CROWN — Architecture & Rules Context (`v1.0.0`)

> **MANDATORY RULE FOR ALL FUTURE AI SESSIONS:** Whenever you add or change features, ALWAYS (1) register matching debug commands in `src/debugConsole.js` via `registerCommand()`, and (2) update both `CONTEXT.md` and `HANDOFF.md` before finishing.

## 1. Core Specs & Importmap
- **Logical Playfield:** `540 x 960` units (8-segment chamfered octagon, inset `22px`, corner chamfer `44px`).
- **Build-Free ES Modules (`index.html` importmap):**
  - `pixi.js` -> `https://esm.sh/pixi.js@8`
  - `pixi-filters` -> `https://esm.sh/pixi-filters@6?external=pixi.js`
  - `gsap` -> `https://esm.sh/gsap@3`
  - `tone` -> `https://esm.sh/tone@15`

## 2. Strict PixiJS v8 & Performance Rules
- **Zero v7 syntax:** NEVER use `beginFill`, `endFill`, `lineStyle`, `app.view`, or add child objects to `PIXI.Graphics`. Always call `g.clear()` before shape-first chaining (`g.poly([...]).fill(...).stroke(...)`).
- **60 FPS Filter Rule:** `worldContainer.filters` MUST be set to `null` whenever impact frames (`ColorMatrixFilter`), `RGBSplitFilter`, and `ShockwaveFilter` are idle.
- **Pooled Mutation Caps:**
  - `tether_wire`: max 4 active wires
  - `prism_split`: max 12 active phantom bullets
  - `glass_shard`: max 18 active splinters
  - `phantom_trail`: max 10 active mines
- **Infinite Recursion Guard:** Only the primary Crown Bullet (`bullet.isPrimary === true`) emits `onFire`, `onTick`, `onBounce`, `onParry`, and `onYank` hooks. Secondary projectiles never re-trigger mutations.

## 3. Physics, Organic Parry Spread & Anti-Loop Guard
- **Angle/Velocity Convention:** Always `vx = Math.cos(angle) * speed`, `vy = Math.sin(angle) * speed`, and `angle = Math.atan2(dy, dx)`. Outer wall normals point inward toward `(270, 480)`.
- **Organic Parry Spread (`src/physics.js`):**
  - Standard parry: `±0.06 rad` (`±3.4°`) jitter.
  - Room 10 Boss Rally Assist (`ON`): `±0.022 rad` (`±1.25°`) jitter.
- **Anti-Loop Ricochet Guard:**
  - Bounce #1: `100%` pure specular reflection (keeps 1-bounce Aim Laser accurate).
  - Bounce #2+: `±0.015 rad` surface drift.
  - Axis-Trap Rescue: if `|vx| < speed * 0.085 || |vy| < speed * 0.085`, nudges outgoing angle by `0.07–0.11 rad` toward arena center `(270, 480)`.

## 4. Scoring, Daily Seed & Endless Overdrive
- **Scoring:** `DART = 100`, `AEGIS = 180`, `LANCE = 180`, `VEX = 220` × `1 + min(parryChain, 12) * 0.25` (max `4.0x`). Parry `+50 * tier`, Flawless Room `+500 * loop`, Guard Break `+1000 * loop`, Arbiter Defeat `+3000 * loop`.
- **Daily Run (`src/rng.js`):** Mulberry32 PRNG seeded from local `YYYY-MM-DD`.
- **Endless Overdrive (`loopCount >= 2`):** Carries over all mutations, score, and maxHp (+1 Heart heal); scales enemy speed (`+8%/loop`, cap `+32%`) and count (`+1` Loop 2, `+2` Loop 3+); rolls 3 repeatable Overdrive Boosts once all 12 mutations are owned.
- **Records (`localStorage` key `osc_records_v1`):** `bestScore`, `bestRoom`, `bestLoop`, `bestParryChain`, `fastestBossClearSec`, `totalRuns`, `bossClears`, and `daily`.

## 5. Complete File Map (`v1.0.0`)
- `index.html`, `style.css`, `manifest.json` — PWA shell, Title, HUD, Overlays, Debug Console.
- `src/config.js` — Palette, bounds, wall normals, tier/boss/mutation constants.
- `src/rng.js` — Mulberry32 deterministic PRNG & Daily Seed switcher.
- `src/records.js` — Safe `try/catch` `localStorage` records manager.
- `src/arenas.js` — Modular reflector layouts & Rooms 1–10.
- `src/enemies.js` — `DART`, `AEGIS`, `LANCE`, `VEX` AI + loop scaling + fair spawn guard.
- `src/bossVisuals.js` & `src/boss.js` — Room 10 Arbiter rig, 1.55s intro, 3-phase Dead-Man's Volley.
- `src/sprites.js` — Player/Enemy/Bullet rigs & `createMutationFxLayer`.
- `src/physics.js` — Sub-stepped CCD, enemy separation, organic spread, axis-trap rescue.
- `src/entities.js` — Player & Bullet state machines, `resetRoomModifiers()`.
- `src/input.js` — PC Hold-Space + Mobile dual-pointerId controller.
- `src/fx.js` — Hit-stop, filters, shatter shards, Capacitor/Web Haptics bridge.
- `src/audio.js` — Procedural Tone.js synth engine behind `Tone.Limiter(-3)`.
- `src/hooks.js` & `src/mutations.js` — 6-hook bus, 12 launch mutations, 3 Overdrive Boosts.
- `src/ui.js` — Title Screen, Records, Score HUD, GSAP Draft, Pause/Options.
- `src/debugConsole.js` & `src/main.js` — Backtick terminal (26 commands) & game loop.

## 6. Debug Console Commands (26)
- Core/M3: `help`, `god`, `hp <n>`, `room <1-10>`, `clear`, `spawn <dart|aegis|lance|vex> [n]`, `tier <1|2|3>`, `reload`, `speed <0.1-3.0>`, `hitboxes`, `kill`, `reset`.
- M4 Mutations: `draft`, `mut <id>`, `unmut <id>`, `listmuts`, `clearmuts`.
- M5 Boss: `boss [skip]`, `phase <1|2|3>`, `guardbreak`, `posture <0.1-3.0>`, `rallyassist <on|off>`.
- M6 Launch: `loop <n>`, `score <n>`, `overdrive`, `clearrecords`.

## 7. Expansion Guide
- **New Mutation:** Add an entry to `MUTATIONS` in `src/mutations.js` using the 6 hooks (`onFire`, `onTick`, `onBounce`, `onParry`, `onYank`, `onKill`).
- **New Enemy:** Add spec to `ENEMY_TYPES` + AI branch in `src/enemies.js` and rig branch in `createEnemyRig()` (`src/sprites.js`).
- **New Arena Pack:** Add CCW obstacle polygons to `RAW_LAYOUTS` in `src/arenas.js`.
- **Boss #2:** Clone the `src/boss.js` + `src/bossVisuals.js` pattern and hook into `ROOMS` at Room 20.
