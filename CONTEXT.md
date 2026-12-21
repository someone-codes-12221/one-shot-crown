# ONE-SHOT CROWN — Living Architecture & Rules (`CONTEXT.md`)

> **CRITICAL DEPLOYMENT RULE:** NEVER run `git push`, publish, or trigger a GitHub Pages deployment unless the user explicitly asks to deploy. GitHub Pages deployment (`.github/workflows/deploy.yml`) is strictly manual-only (`workflow_dispatch:`).

## Current Version
**`v1.3.0` — MIDNIGHT ZINE & PRECISION COMBAT EDITION** (Single-Pass ES Modules, No Build Step)

## Tech Stack & Importmap
- `pixi.js`: `https://esm.sh/pixi.js@8`
- `pixi-filters`: `https://esm.sh/pixi-filters@6?external=pixi.js`
- `gsap`: `https://esm.sh/gsap@3`
- `tone`: `https://esm.sh/tone@15`
- Fonts: `Archivo Black`, `Silkscreen`, `IBM Plex Mono` (with clean system fallbacks).

## Non-Negotiable Technical Rules
1. **PixiJS v8 Strictness:** Zero v7 syntax (`beginFill`, `endFill`, `lineStyle`, `app.view`, `drawCircle`, `drawRect`, `drawPolygon`, or adding children to `PIXI.Graphics`). Clear dynamic Graphics with `g.clear()` before shape-first chaining.
2. **Mobile 60 FPS Pooling & Filter Rule:** `worldContainer.filters` MUST return to `null` immediately when impact frames, `ShockwaveFilter`, or `RGBSplitFilter` finish (and ALWAYS reset to `null` on `GAME_OVER`). Secondary pools are capped: Prism Phantoms (12), Glass/Fracture Shards (18), Phantom Mines (10), Echo Slash Waves (4), Crystalline Nova Rings (6).
3. **GitHub Pages Relative Paths:** All local asset, script, CSS, and manifest paths MUST be `./`-relative. `.nojekyll` is present at root.
4. **Tone.js v15 Monotonic Scheduler:** `src/audio.js` routes all SFX (including `playDash`, `playDashParry`, `playGreedPick`) through `WeakMap` `getSafeAudioTime()` (`minGap = 0.014s`, `maxLead = 0.075s`). `src/music.js` guards every `Tone.Sequence` voice via `safeVoice` (`0.004s` gap).
5. **Midnight Zine UI & DOM Integrity:** Strictly `border-radius: 0`, `0-blur` hard offset shadows, halftone dot strips, unboxed floating combat HUD, zine Draft/Greed slips, and `pointer-events: none` on all hidden overlays.
6. **Sniper-Cone Parry (`±26°`, Zero Parry RNG, `90ms` Buffer):** `findParryLockTarget()` scans enemies within `±0.45 rad` (`±26°`) of `player.moveAngle` (with `±0.28 rad` Prop fallback and Twin Crown dual-lock). Live `[ ]` brackets track the locked target. `90ms` `parryBufferTimer` catches near-edge parries. Wall bounces retain anti-loop rescue.
7. **Phase Dash (`Left Ctrl`/`O` & Mobile Right-Flick):** `0.18s` pure-phase invulnerability on a `3.5s` cooldown (`-25%` with `ricochet_blade` **BLADE PHASE**), auto-hiding overhead recharge bar, and tight `0.11s` (`0.14s` w/ Blade Phase) Manual Dash-Parry window granting instant cooldown reset + 2-frame B&W snap.
8. **Round-End Immunity (`roomClearSafe`):** Final enemy kill or Boss defeat immediately engages `roomClearSafe = true`, neutralizing all live bullets (`safeClear = true`), Lance beams, and Vex captures.
9. **Mid-Run Greed Deals (`src/greed.js`):** Deterministic (`RunRNG`) 2-deal Black Ink offers after Rooms 3 & 6 (filtering invalid HP/Glass/Reroll offers).
10. **Death-Frame Freeze & Red-Circle Autopsy:** Fatal hits freeze the exact combat frame (`filters = null`), draw an animated crimson SVG circle + `FATAL // <CAUSE>` tag over the killer, and dock `#gameover-overlay` in the opposite half.

## Debug Console (`Backtick` `` ` ``) — 41 Commands
`help`, `god`, `hp`, `room`, `clear`, `spawn`, `tier`, `reload`, `speed`, `hitboxes`, `kill`, `reset`, `draft`, `mut`, `unmut`, `listmuts`, `clearmuts`, `boss`, `phase`, `guardbreak`, `posture`, `rallyassist`, `loop`, `score`, `overdrive`, `clearrecords`, `unlockall`, `lockall`, `crown`, `decree`, `music`, `synergies`, `fuse`, `rerolls`, `apex`, `spawnprop`, `dash`, `greed`, `autopsy`, `aimdebug`, `clearroom`.
