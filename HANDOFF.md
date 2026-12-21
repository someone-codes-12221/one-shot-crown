# ONE-SHOT CROWN — Handoff (`HANDOFF.md`)

## Current State: `v1.2.0` (Local Commit — Not Pushed)
Area 1 Peak Polish & Synergy Edition is complete and verified locally.

### What Was Added in `v1.2.0`
1. **Bulletproof Tone.js Monotonic Scheduler (`src/audio.js`, `src/music.js`):** `WeakMap` `getSafeAudioTime` + per-voice sequence guard eliminates `Start time must be strictly greater than previous start time` errors.
2. **360° Momentum Parry & Directional Ring Tick (`src/entities.js`, `src/physics.js`, `src/sprites.js`):** Smooth `player.moveAngle` heading with live inner-ring chevron tick and 35° Boss Rally Assist cone.
3. **Glass Crown Overhaul (`src/crowns.js`):** `+15%` Speed & Parry Ring, `1.2x` T2 start, `1.15x` T3 speed, `62px` Crystalline Nova on primary kills, `1.35x` Boss posture damage, `1.75x` Score.
4. **18 Mutations & 9 Auto-Fusing Duo Synergies (`src/mutations.js`, `src/synergies.js`):** Added `chrono_yank`, `ricochet_blade`, `magnetic_pin`, `echo_slash`, `volatile_core`, `orbit_sentinel` and 9 automatic Duo Synergies with GSAP fusion banner & gold HUD chips.
5. **Earned Draft Rerolls & `SYNERGY READY` Badges (`src/ui.js`, `src/main.js`):** Flawless clears & Apex kills bank Rerolls (max 5); Draft cards completing a Duo highlight with `⚡ SYNERGY: <NAME>`.
6. **Overcharge Gates, Fracture Pillars & Gilded Apex Enemies (`src/arenas.js`, `src/enemies.js`, `src/sprites.js`):** Gates in Rooms 4/6/8, shatterable Fracture Pillars in Rooms 5/7/9, and Gilded Apex variants in Rooms 6–9.
7. **5 New Debug Console Commands (36 total):** `synergies`, `fuse`, `rerolls`, `apex`, `spawnprop`.

### Verification Run
- `node --check` on all `src/*.js` files (`SYNTAX_OK`).
- ES module import/export audit (`IMPORT_AUDIT_ISSUES: 0`) & DOM ID audit (`DOM_AUDIT_DONE`).
- Zero PixiJS v7 syntax (`PIXI_V8_OK`) & valid `manifest.json` (`MANIFEST_OK`).
- **Note:** Committed locally on `main`; `git push` was intentionally NOT run.
