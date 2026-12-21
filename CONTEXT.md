# ONE-SHOT CROWN — Living Architecture & Rules (`CONTEXT.md`)

> **CRITICAL DEPLOYMENT RULE:** NEVER run `git push`, publish, or trigger a GitHub Pages deployment unless the user explicitly asks to deploy. GitHub Pages deployment (`.github/workflows/deploy.yml`) is strictly manual-only (`workflow_dispatch:`).

## Current Version
**`v1.1.0` — CROWNS, DECREES & ADAPTIVE OST** (Single-Pass ES Modules, No Build Step)

## Tech Stack & Importmap
- `pixi.js`: `https://esm.sh/pixi.js@8`
- `pixi-filters`: `https://esm.sh/pixi-filters@6?external=pixi.js`
- `gsap`: `https://esm.sh/gsap@3`
- `tone`: `https://esm.sh/tone@15`

## Non-Negotiable Technical Rules
1. **PixiJS v8 Strictness:** Zero v7 syntax (`beginFill`, `endFill`, `lineStyle`, `app.view`, `drawCircle`, `drawRect`, `drawPolygon`, or adding children to `PIXI.Graphics`). Clear dynamic Graphics with `g.clear()` before shape-first chaining.
2. **Mobile 60 FPS Filter Rule:** `worldContainer.filters` MUST return to `null` immediately when impact frames, `ShockwaveFilter`, or `RGBSplitFilter` finish. All filter creation wrapped in `try/catch` using v6 options-object constructors.
3. **GitHub Pages Relative Paths:** All asset, script, CSS, and manifest paths MUST be `./`-relative. `.nojekyll` is present at root.
4. **Tone.js v15 Sequence Safety:** Use `Tone.getTransport ? Tone.getTransport() : Tone.Transport`. Pass the callback `time` parameter inside every `Tone.Sequence` (never `Tone.now()`). Stop & dispose previous sequences before switching tracks.
5. **Storage & Auto-Pause Safety:** Wrap all `localStorage` calls in `try/catch`. Auto-pause & mute music on `visibilitychange` / `blur`.

## Architecture Map (`src/`)
- `src/config.js`: Palette, 540×960 arena bounds, outer chamfered octagon normals, `DRAFT_ROOMS: [2, 5, 8]`, player/bullet/boss tuning.
- `src/crowns.js`: 4 Unlockable Starting Crowns (`iron`, `twin`, `heavy`, `glass`) with `primaryBullets[]` scaling, Heavy Snap-Grapple (`0.22s` Armored Ram / `0.65s` CD), and Glass Tier-2/1-HP rules.
- `src/decrees.js`: 5 Mix-and-Match Cursed Decrees (`haste`, `scarcity`, `fragility`, `volatility`, `sovereign`), `+0.25x` Score each, disabled in Daily Run.
- `src/music.js`: Adaptive Undertale-inspired Tone.js OST (`title`, `combat` + Overdrive arp layer, `boss` + Phase 3 key change, `victory`, Draft/Pause `620 Hz` lowpass sweep).
- `src/records.js`: `osc_records_v1` & `osc_unlocks_v1` persistence + `checkAndGrantUnlocks(event)`.
- `src/arenas.js`: Rooms 1–10 modular reflector layouts + Room 10 dynamic Phase 2 45° reflectors.
- `src/enemies.js` & `src/boss.js` & `src/bossVisuals.js`: 4 enemies (`DART`, `AEGIS`, `LANCE`, `VEX`) + 3-phase Arbiter boss fight.
- `src/hooks.js` & `src/mutations.js`: 6-hook event bus (`onFire`, `onTick`, `onBounce`, `onParry`, `onYank`, `onKill`) + 12 launch mutations + 3 Overdrive Boost fallbacks.
- `src/physics.js`, `src/entities.js`, `src/sprites.js`, `src/input.js`, `src/fx.js`, `src/audio.js`, `src/ui.js`, `src/debugConsole.js`, `src/rng.js`, `src/main.js`.

## Debug Console (`Backtick` `` ` ``) — 31 Commands
`help`, `god`, `hp`, `room`, `clear`, `spawn`, `tier`, `reload`, `speed`, `hitboxes`, `kill`, `reset`, `draft`, `mut`, `unmut`, `listmuts`, `clearmuts`, `boss`, `phase`, `guardbreak`, `posture`, `rallyassist`, `loop`, `score`, `overdrive`, `clearrecords`, `unlockall`, `lockall`, `crown`, `decree`, `music`.
