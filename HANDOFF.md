# ONE-SHOT CROWN — Handoff (`v1.4.0`)

## Current State
- **Version:** `v1.4.0 (Ink-Kinetic Visuals & The Arbiter Rework)`
- **Branch:** `main` (local commit only; **do NOT `git push`** unless explicitly requested).
- **Verified:** All ES module imports/exports, `node --check`, PixiJS v8 compliance, and `manifest.json` relative paths (`./`) verified clean.

## Key Files Updated in `v1.4.0`
- `src/audio.js`: Added `playCutFrame`, `playWallRecoil`, `playBossGuardDeflect`, `playBossBlinkVolley`, `playBossExecuteReady`, `playBossExecuteSlash` (monotonic `safeTrigger`).
- `src/entities.js`: Snappy `55*dt` / `42*dt` movement, counter-strafe zeroing, `40ms` diagonal-release grace, Phase Dash `1.38x/0.68x` squash-stretch, `bouncesSinceParry` / `isDashParried` / `isBlinkVolley` tracking.
- `src/sprites.js`: Persistent `floorRT` (`RenderTexture`) ink scars, spring-loaded wall recoil, Tier 1/2/3 calligraphic bullet trails, enemy squash/stretch/smears, `createCutFrameLayer`, `createRoomTransitionLayer`.
- `src/arenas.js`: Added `arbiter_mirror_pillars` layout.
- `src/boss.js` & `src/bossVisuals.js`: Complete 3-Phase Arbiter rework (Flank anchors + Crescent Ink Wave, Directional Guard + Mirror Pillars, Blink-Volley + Chalk Execution Lines, `BANK ×1.5` / `DASH CRIT ×2` / `HIJACK ×2`, `1.8s` `STAGGER_EXECUTE` finisher).
- `src/physics.js`: `bouncesSinceParry` tracking, `checkBossInkWaveHit`, `checkBossChalkLineHit`.
- `src/main.js`: Camera micro-zoom (`1.04–1.055x`), soft bullet lead (`±8px`, `0` on `GAME_OVER`), `180ms` ink-panel transitions, 4 new debug commands (`scar`, `cutframe`, `bossphase`, `bossexecute` -> 45 total).
