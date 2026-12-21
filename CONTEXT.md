# ONE-SHOT CROWN — Living Architecture & Rules (`CONTEXT.md`)

> **CRITICAL DEPLOYMENT RULE:** NEVER run `git push`, publish, or trigger a GitHub Pages deployment unless the user explicitly asks to deploy. GitHub Pages deployment (`.github/workflows/deploy.yml`) is strictly manual-only (`workflow_dispatch:`).

## Current Version
**`v1.2.0` — AREA 1 PEAK POLISH & SYNERGY EDITION** (Single-Pass ES Modules, No Build Step)

## Tech Stack & Importmap
- `pixi.js`: `https://esm.sh/pixi.js@8`
- `pixi-filters`: `https://esm.sh/pixi-filters@6?external=pixi.js`
- `gsap`: `https://esm.sh/gsap@3`
- `tone`: `https://esm.sh/tone@15`

## Non-Negotiable Technical Rules
1. **PixiJS v8 Strictness:** Zero v7 syntax (`beginFill`, `endFill`, `lineStyle`, `app.view`, `drawCircle`, `drawRect`, `drawPolygon`, or adding children to `PIXI.Graphics`). Clear dynamic Graphics with `g.clear()` before shape-first chaining.
2. **Mobile 60 FPS Pooling & Filter Rule:** `worldContainer.filters` MUST return to `null` immediately when impact frames, `ShockwaveFilter`, or `RGBSplitFilter` finish. Secondary pools are capped: Prism Phantoms (12), Glass/Fracture Shards (18), Phantom Mines (10), Echo Slash Waves (4), Crystalline Nova Rings (6).
3. **GitHub Pages Relative Paths:** All asset, script, CSS, and manifest paths MUST be `./`-relative. `.nojekyll` is present at root.
4. **Tone.js v15 Monotonic Scheduler:** `src/audio.js` routes all triggers through `WeakMap` `getSafeAudioTime()` (`minGap = 0.014s`, `maxLead = 0.075s`). `src/music.js` guards every `Tone.Sequence` voice via `safeVoice` (`0.004s` gap) and disposes old sequences before switching tracks.
5. **Infinite Recursion & Boss Anti-Cheese:** Only `bullet.isPrimary === true` triggers primary hooks (`onFire`, `onBounce`, `onParry`, `onTick`, `onYank`). All passive mutation/synergy damage to The Arbiter obeys `0.45s` per-source ICD and the `0.50` posture floor.
6. **360° Momentum Parry:** `player.moveAngle` (smoothed while moving, preserved when stopping) drives parry redirection (`±0.085 rad` spread; Boss Rally Assist softens within `0.62 rad` with `±0.032 rad` spread).
7. **Storage & Auto-Pause Safety:** Wrap all `localStorage` calls in `try/catch`. Auto-pause & mute music on `visibilitychange` / `blur`.

## Architecture Map (`src/`)
- `src/config.js`: Palette, 540×960 arena bounds, outer chamfered octagon normals, `DRAFT_ROOMS: [2, 5, 8]`, player/bullet/boss tuning.
- `src/crowns.js`: 4 Unlockable Starting Crowns (`iron`, `twin`, `heavy`, `glass` with `+15%` speed/parry, `1.2x` T2 start, `1.15x` T3 speed, `62px` Crystalline Nova, `1.35x` boss posture, `1.75x` score).
- `src/decrees.js`: 5 Mix-and-Match Cursed Decrees (`haste`, `scarcity`, `fragility`, `volatility`, `sovereign`).
- `src/synergies.js`: 9 Auto-Fusing Duo Synergies (`tesla_fence`, `shatter_prism`, `singularity_mine`, `phantom_step`, `railwave_overdrive`, `solar_juggernaut`, `chrono_siphon`, `crimson_seeker`, `chain_reactor`).
- `src/mutations.js`: 18 Launch Mutations (6-hook event bus) + 3 Overdrive Boost fallbacks.
- `src/arenas.js`: Rooms 1–10 modular layouts + Overcharge Gates (Rooms 4, 6, 8) & Fracture Pillars (Rooms 5, 7, 9).
- `src/enemies.js` & `src/boss.js` & `src/bossVisuals.js`: 4 enemies + Gilded Apex variants (Rooms 6–9) + 3-phase Arbiter boss fight.
- `src/music.js`, `src/audio.js`, `src/records.js`, `src/physics.js`, `src/entities.js`, `src/sprites.js`, `src/input.js`, `src/fx.js`, `src/ui.js`, `src/debugConsole.js`, `src/rng.js`, `src/main.js`.

## Debug Console (`Backtick` `` ` ``) — 36 Commands
`help`, `god`, `hp`, `room`, `clear`, `spawn`, `tier`, `reload`, `speed`, `hitboxes`, `kill`, `reset`, `draft`, `mut`, `unmut`, `listmuts`, `clearmuts`, `boss`, `phase`, `guardbreak`, `posture`, `rallyassist`, `loop`, `score`, `overdrive`, `clearrecords`, `unlockall`, `lockall`, `crown`, `decree`, `music`, `synergies`, `fuse`, `rerolls`, `apex`, `spawnprop`.
